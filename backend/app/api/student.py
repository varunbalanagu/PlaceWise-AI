from datetime import date, datetime, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.common import question_payload, recommended_tests, topic_by_name
from app.api.drives import eligibility_for
from app.db import get_db
from app.models import (
    Assessment,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResponse,
    AuditEvent,
    Company,
    DriveRequirement,
    InterviewQuestion,
    InterviewResponse,
    InterviewSession,
    LearningResource,
    Notification,
    PlacementDrive,
    Question,
    RecommendationLog,
    SkillRecord,
    StudentProfile,
    StudyPlan,
    StudyTask,
    Topic,
    TopicMastery,
    TopicMasteryHistory,
    User,
)
from app.schemas import (
    AssessmentSubmit,
    InterviewCreate,
    InterviewResponseCreate,
    ProfileUpdate,
    QuestionCreate,
    SkillGapAnalyzeRequest,
    SkillCreate,
    TaskCreate,
    TaskUpdate,
)
from app.security import get_current_user, require_roles
from ml.skill_gap import ModelNotReadyError, analyze as analyze_job_description

router = APIRouter(tags=["students"])


def profile_payload(db: Session, profile: StudentProfile) -> dict:
    rows = db.execute(
        select(SkillRecord, Topic).join(Topic, Topic.id == SkillRecord.topic_id)
        .where(SkillRecord.profile_id == profile.id)
        .order_by(Topic.name)
    ).all()
    return {
        "userId": profile.user_id,
        "cgpa": profile.cgpa,
        "branch": profile.branch,
        "graduationYear": profile.graduation_year,
        "backlogs": profile.backlogs,
        "skills": [
            {
                "id": skill.id,
                "name": topic.name,
                "category": skill_category(topic.category),
                "masteryPercent": skill.mastery_percent,
                "verified": skill.verified,
            }
            for skill, topic in rows
        ],
        "targetCompanies": profile.target_companies,
        "resumeUrl": profile.resume_url,
        "overallReadinessScore": round(
            sum(skill.mastery_percent for skill, _ in rows) / len(rows)
        ) if rows else 0,
    }


def skill_category(category: str) -> str:
    known = {"Aptitude", "DSA", "System Design", "Web Tech", "Core CS", "Soft Skills"}
    return category if category in known else "Core CS"


@router.get("/student/profile")
def get_profile(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    if profile is None:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return profile_payload(db, profile)


@router.put("/student/profile")
def update_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    if profile is None:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)
        db.flush()
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile_payload(db, profile)


@router.post("/student/skills")
def add_skill(
    payload: SkillCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    if profile is None:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    topic = db.scalar(select(Topic).where(Topic.name == payload.name))
    if topic is None:
        topic = Topic(name=payload.name, category=payload.category)
        db.add(topic)
        db.flush()
    skill = db.scalar(
        select(SkillRecord).where(SkillRecord.profile_id == profile.id, SkillRecord.topic_id == topic.id)
    )
    if skill is None:
        skill = SkillRecord(profile_id=profile.id, topic_id=topic.id)
        db.add(skill)
    skill.mastery_percent = payload.mastery_percent
    skill.verified = payload.verified
    db.commit()
    db.refresh(profile)
    return profile_payload(db, profile)


@router.post("/skill-gap/analyze")
def analyze_skill_gap(
    payload: SkillGapAnalyzeRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    skills = []
    if profile:
        rows = db.execute(
            select(SkillRecord, Topic)
            .join(Topic, Topic.id == SkillRecord.topic_id)
            .where(SkillRecord.profile_id == profile.id)
        ).all()
        skills = [
            {"name": topic.name, "masteryPercent": skill.mastery_percent}
            for skill, topic in rows
        ]
    try:
        result = analyze_job_description(
            payload.job_description,
            skills,
            required_mastery_percent=payload.required_mastery_percent,
        )
    except ModelNotReadyError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    result["recommendedTests"] = recommended_tests(db, result["recommendedTestTopics"])
    db.add(
        RecommendationLog(
            student_id=user.id,
            model_version_id=None,
            input_summary={
                "jobDescriptionLength": len(payload.job_description),
                "studentSkillCount": len(skills),
            },
            output_summary={
                "modelVersion": result["modelVersion"],
                "gapCount": len(result["skillGaps"]),
            },
        )
    )
    db.commit()
    return result


@router.post("/skill-gap/create-assessment", status_code=status.HTTP_201_CREATED)
def create_gap_assessment(
    payload: SkillGapAnalyzeRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    skills = []
    if profile:
        rows = db.execute(
            select(SkillRecord, Topic)
            .join(Topic, Topic.id == SkillRecord.topic_id)
            .where(SkillRecord.profile_id == profile.id)
        ).all()
        skills = [
            {"name": topic.name, "masteryPercent": skill.mastery_percent}
            for skill, topic in rows
        ]
    try:
        result = analyze_job_description(
            payload.job_description,
            skills,
            required_mastery_percent=payload.required_mastery_percent,
        )
    except ModelNotReadyError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    gap_topics = [
        gap["skillName"]
        for gap in result["skillGaps"]
        if gap["gapPercent"] > 0
    ]
    selected_questions: list[Question] = []
    for topic_name in gap_topics:
        topic = db.scalar(select(Topic).where(Topic.name == topic_name))
        if topic is None:
            continue
        questions = db.scalars(
            select(Question)
            .where(Question.topic_id == topic.id, Question.active.is_(True))
            .order_by(Question.created_at.desc())
            .limit(5)
        ).all()
        selected_questions.extend(questions)
        if len(selected_questions) >= 15:
            selected_questions = selected_questions[:15]
            break

    if not selected_questions:
        raise HTTPException(
            status_code=409,
            detail="No active assessment questions are configured for the identified skill gaps.",
        )

    assessment = Assessment(
        id=f"gap-{uuid.uuid4()}",
        title="ML Gap Assessment",
        duration_minutes=max(15, len(selected_questions) * 2),
        active=True,
    )
    db.add(assessment)
    db.flush()
    for position, question in enumerate(selected_questions, start=1):
        db.add(
            AssessmentQuestion(
                assessment_id=assessment.id,
                question_id=question.id,
                position=position,
            )
        )
    db.add(
        RecommendationLog(
            student_id=user.id,
            model_version_id=None,
            input_summary={
                "jobDescriptionLength": len(payload.job_description),
                "studentSkillCount": len(skills),
                "action": "gap_assessment_created",
            },
            output_summary={
                "modelVersion": result["modelVersion"],
                "gapCount": len(gap_topics),
                "assessmentId": assessment.id,
                "questionCount": len(selected_questions),
            },
        )
    )
    db.commit()
    result["generatedAssessment"] = {
        "id": assessment.id,
        "title": assessment.title,
        "durationMinutes": assessment.duration_minutes,
        "questionCount": len(selected_questions),
        "topicsCovered": gap_topics,
    }
    return result


@router.get("/topics")
def list_topics(db: Session = Depends(get_db)):
    return [{"id": topic.id, "name": topic.name, "category": topic.category} for topic in db.scalars(select(Topic).order_by(Topic.name))]


@router.get("/questions")
def list_questions(
    topic: str | None = None,
    difficulty: str | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Question, Topic).join(Topic, Topic.id == Question.topic_id).where(Question.active.is_(True))
    if topic and topic.lower() != "all":
        stmt = stmt.where(func.lower(Topic.name) == topic.lower())
    if difficulty and difficulty.lower() != "all":
        stmt = stmt.where(func.lower(Question.difficulty) == difficulty.lower())
    rows = db.execute(stmt.order_by(Question.created_at.desc()).limit(limit).offset(offset)).all()
    return [question_payload(question, topic_row, include_answer=user.role == "admin") for question, topic_row in rows]


@router.get("/assessments/{assessment_id}")
def get_assessment(
    assessment_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    assessment = db.get(Assessment, assessment_id)
    if assessment is None or not assessment.active:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    rows = db.execute(
        select(Question, Topic)
        .join(AssessmentQuestion, AssessmentQuestion.question_id == Question.id)
        .join(Topic, Topic.id == Question.topic_id)
        .where(AssessmentQuestion.assessment_id == assessment.id, Question.active.is_(True))
        .order_by(AssessmentQuestion.position)
    ).all()
    if not rows:
        raise HTTPException(status_code=404, detail="Assessment has no active questions.")
    questions = [question_payload(question, topic, include_answer=False) for question, topic in rows]
    return {
        "id": assessment.id,
        "title": assessment.title,
        "durationMinutes": assessment.duration_minutes,
        "totalQuestions": len(questions),
        "topicsCovered": list(dict.fromkeys(question["topic"] for question in questions)),
        "questions": questions,
    }


def attempt_payload(db: Session, attempt: AssessmentAttempt) -> dict:
    rows = db.execute(
        select(AssessmentResponse, Question, Topic)
        .join(Question, Question.id == AssessmentResponse.question_id)
        .join(Topic, Topic.id == Question.topic_id)
        .where(AssessmentResponse.attempt_id == attempt.id)
        .order_by(Question.created_at, Question.id)
    ).all()
    topic_data: dict[str, dict[str, int]] = {}
    review = []
    for response, question, topic in rows:
        bucket = topic_data.setdefault(topic.name, {"total": 0, "correct": 0})
        bucket["total"] += 1
        bucket["correct"] += int(response.is_correct)
        review.append(
            {
                "question": question_payload(question, topic, include_answer=True),
                "userSelectedOptionId": response.selected_option_id,
                "isCorrect": response.is_correct,
            }
        )
    return {
        "assessmentId": attempt.assessment_id,
        "submissionId": attempt.id,
        "scorePercentage": attempt.score_percent,
        "totalQuestions": attempt.total_questions,
        "correctAnswersCount": attempt.correct_count,
        "percentileRank": None,
        "passed": attempt.score_percent >= 60,
        "timeTakenMinutes": attempt.time_taken_minutes,
        "completedAt": attempt.completed_at.isoformat(),
        "topicBreakdown": [
            {
                "topic": name,
                "total": values["total"],
                "correct": values["correct"],
                "scorePercent": round(values["correct"] * 100 / values["total"]),
            }
            for name, values in topic_data.items()
        ],
        "answersReview": review,
    }


@router.post("/assessments/{assessment_id}/submit", status_code=status.HTTP_201_CREATED)
def submit_assessment(
    assessment_id: str,
    payload: AssessmentSubmit,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    assessment = db.get(Assessment, assessment_id)
    if assessment is None or not assessment.active:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    question_rows = db.execute(
        select(Question, Topic)
        .join(AssessmentQuestion, AssessmentQuestion.question_id == Question.id)
        .join(Topic, Topic.id == Question.topic_id)
        .where(AssessmentQuestion.assessment_id == assessment.id, Question.active.is_(True))
    ).all()
    answers_by_id = {answer.question_id: answer for answer in payload.answers}
    if len(answers_by_id) != len(payload.answers):
        raise HTTPException(status_code=422, detail="Only one answer per question may be submitted.")
    question_ids = {question.id for question, _ in question_rows}
    if set(answers_by_id) - question_ids:
        raise HTTPException(status_code=422, detail="Submission contains a question outside this assessment.")

    total = len(question_rows)
    if total == 0:
        raise HTTPException(status_code=409, detail="Assessment has no active questions.")
    scored = [
        (question, topic, answers_by_id.get(question.id), bool(
            answers_by_id.get(question.id)
            and answers_by_id[question.id].selected_option_id == question.correct_option_id
        ))
        for question, topic in question_rows
    ]
    correct_count = sum(int(is_correct) for _, _, _, is_correct in scored)
    total_seconds = sum(answer.time_spent_seconds for _, _, answer, _ in scored if answer is not None)
    attempt = AssessmentAttempt(
        assessment_id=assessment.id,
        student_id=user.id,
        score_percent=round(correct_count * 100 / total, 2),
        correct_count=correct_count,
        total_questions=total,
        time_taken_minutes=round(total_seconds / 60),
    )
    db.add(attempt)
    db.flush()
    topic_counts: dict[str, list[int]] = {}
    for question, topic, answer, is_correct in scored:
        db.add(
            AssessmentResponse(
                attempt_id=attempt.id,
                question_id=question.id,
                selected_option_id=answer.selected_option_id if answer else "",
                is_correct=is_correct,
                time_spent_seconds=answer.time_spent_seconds if answer else 0,
                flagged=answer.flagged if answer else False,
            )
        )
        pair = topic_counts.setdefault(topic.id, [0, 0])
        pair[0] += 1
        pair[1] += int(is_correct)
    for topic_id, (count, correct) in topic_counts.items():
        mastery = round(correct * 100 / count)
        existing = db.scalar(
            select(TopicMastery).where(TopicMastery.student_id == user.id, TopicMastery.topic_id == topic_id)
        )
        if existing is None:
            db.add(TopicMastery(student_id=user.id, topic_id=topic_id, mastery_percent=mastery))
        else:
            existing.mastery_percent = mastery
        db.add(TopicMasteryHistory(student_id=user.id, topic_id=topic_id, mastery_percent=mastery))
        profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
        skill = db.scalar(
            select(SkillRecord).where(SkillRecord.profile_id == profile.id, SkillRecord.topic_id == topic_id)
        ) if profile else None
        if profile and skill is None:
            db.add(SkillRecord(profile_id=profile.id, topic_id=topic_id, mastery_percent=mastery, verified=True))
        elif skill:
            skill.mastery_percent = mastery
            skill.verified = True
    db.commit()
    db.refresh(attempt)
    return attempt_payload(db, attempt)


@router.get("/assessment-attempts")
def list_attempts(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    attempts = db.scalars(
        select(AssessmentAttempt).where(AssessmentAttempt.student_id == user.id)
        .order_by(AssessmentAttempt.completed_at.desc())
    ).all()
    return [
        {
            "id": attempt.id,
            "type": "assessment",
            "title": db.get(Assessment, attempt.assessment_id).title,
            "date": attempt.completed_at.date().isoformat(),
            "scorePercent": attempt.score_percent,
            "status": "Passed" if attempt.score_percent >= 70 else "Needs Practice",
            "detailId": attempt.id,
        }
        for attempt in attempts
    ]


@router.get("/assessment-attempts/{attempt_id}")
def get_attempt(
    attempt_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    attempt = db.get(AssessmentAttempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Assessment result not found.")
    if attempt.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only view your own assessment results.")
    return attempt_payload(db, attempt)


@router.get("/assessments/{assessment_id}/result")
def latest_assessment_result(
    assessment_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    attempt = db.scalar(
        select(AssessmentAttempt)
        .where(AssessmentAttempt.assessment_id == assessment_id, AssessmentAttempt.student_id == user.id)
        .order_by(AssessmentAttempt.completed_at.desc())
    )
    if attempt is None:
        raise HTTPException(status_code=404, detail="No submitted assessment result was found.")
    return attempt_payload(db, attempt)


def active_plan(db: Session, user_id: str) -> StudyPlan | None:
    return db.scalar(
        select(StudyPlan).where(StudyPlan.student_id == user_id, StudyPlan.status == "active")
        .order_by(StudyPlan.created_at.desc())
    )


def task_payload(task: StudyTask) -> dict:
    return {
        "id": task.id,
        "title": task.title,
        "category": skill_category(task.category),
        "estimatedMinutes": task.estimated_minutes,
        "completed": task.completed,
        "dueDate": task.due_date.isoformat(),
        "priority": task.priority,
    }


@router.get("/student/study-plan")
@router.get("/study-plans/current/tasks", include_in_schema=False)
def list_study_tasks(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    plan = active_plan(db, user.id)
    if plan is None:
        return []
    return [task_payload(task) for task in db.scalars(select(StudyTask).where(StudyTask.plan_id == plan.id).order_by(StudyTask.due_date, StudyTask.created_at))]


@router.post("/study-plans/generate", status_code=status.HTTP_201_CREATED)
def generate_study_plan(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    skills = db.execute(
        select(SkillRecord, Topic).join(Topic, Topic.id == SkillRecord.topic_id)
        .join(StudentProfile, StudentProfile.id == SkillRecord.profile_id)
        .where(StudentProfile.user_id == user.id)
        .order_by(SkillRecord.mastery_percent.asc())
    ).all()
    if not skills:
        raise HTTPException(
            status_code=409,
            detail="Complete a diagnostic assessment or add verified skills before generating a targeted study plan.",
        )
    plan = StudyPlan(student_id=user.id)
    db.add(plan)
    db.flush()
    for skill, topic in skills:
        if skill.mastery_percent < 80:
            db.add(
                StudyTask(
                    plan_id=plan.id,
                    title=f"Practice {topic.name} fundamentals",
                    category=topic.category,
                    estimated_minutes=30,
                    due_date=date.today(),
                    priority="High" if skill.mastery_percent < 50 else "Medium",
                )
            )
    if not db.scalar(select(StudyTask.id).where(StudyTask.plan_id == plan.id)):
        db.add(
            StudyTask(
                plan_id=plan.id,
                title="Maintain your strong topics with a mixed practice set",
                category="DSA",
                estimated_minutes=30,
                due_date=date.today(),
                priority="Low",
            )
        )
    db.commit()
    return {"id": plan.id, "title": plan.title, "tasks": list_study_tasks(db, user)}


@router.post("/study-plans", status_code=status.HTTP_201_CREATED)
def create_study_plan(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    plan = StudyPlan(student_id=user.id)
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {"id": plan.id, "title": plan.title, "tasks": []}


@router.post("/student/study-plan", status_code=status.HTTP_201_CREATED)
def add_study_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    plan = active_plan(db, user.id)
    if plan is None:
        plan = StudyPlan(student_id=user.id)
        db.add(plan)
        db.flush()
    task = StudyTask(
        plan_id=plan.id,
        title=payload.title,
        category=payload.category,
        estimated_minutes=payload.estimated_minutes,
        due_date=payload.due_date or date.today(),
        priority=payload.priority,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task_payload(task)


@router.patch("/student/study-plan/{task_id}")
def update_study_task(
    task_id: str,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    task = db.get(StudyTask, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Study task not found.")
    plan = db.get(StudyPlan, task.plan_id)
    if plan is None or plan.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only update your own study tasks.")
    task.completed = payload.completed
    db.commit()
    db.refresh(task)
    return [task_payload(item) for item in db.scalars(select(StudyTask).where(StudyTask.plan_id == plan.id))]


@router.get("/study-plans/{plan_id}/tasks")
def tasks_for_plan(
    plan_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    plan = db.get(StudyPlan, plan_id)
    if plan is None:
        raise HTTPException(status_code=404, detail="Study plan not found.")
    if plan.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only view your own study plans.")
    return [task_payload(task) for task in db.scalars(select(StudyTask).where(StudyTask.plan_id == plan.id))]


@router.patch("/study-plans/{plan_id}/tasks/{task_id}")
def update_plan_task(
    plan_id: str,
    task_id: str,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    plan = db.get(StudyPlan, plan_id)
    task = db.get(StudyTask, task_id)
    if plan is None or task is None or task.plan_id != plan_id:
        raise HTTPException(status_code=404, detail="Study plan task not found.")
    if plan.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only update your own study plans.")
    task.completed = payload.completed
    db.commit()
    db.refresh(task)
    return task_payload(task)


INTERVIEW_PROMPTS = [
    "Describe a challenging project you worked on and the trade-offs you considered.",
    "How do you investigate and resolve a production issue under time pressure?",
    "Tell me about a time you received conflicting requirements from stakeholders.",
    "What would you improve in a system you recently built, and why?",
]


def interview_payload(db: Session, session: InterviewSession) -> dict:
    prompts = db.scalars(
        select(InterviewQuestion).where(InterviewQuestion.session_id == session.id)
        .order_by(InterviewQuestion.position)
    ).all()
    responses = db.scalars(
        select(InterviewResponse).where(InterviewResponse.session_id == session.id)
        .order_by(InterviewResponse.created_at)
    ).all()
    q_by_id = {question.id: question for question in prompts}
    messages = []
    for response in responses:
        question = q_by_id[response.question_id]
        messages.extend(
            [
                {"id": f"q-{question.id}", "sender": "ai", "text": question.question_text, "timestamp": question.created_at.strftime("%H:%M")},
                {"id": response.id, "sender": "user", "text": response.response_text, "timestamp": response.created_at.strftime("%H:%M")},
            ]
        )
    next_position = len(responses)
    if next_position < len(prompts):
        question = prompts[next_position]
        messages.append(
            {"id": f"q-{question.id}", "sender": "ai", "text": question.question_text, "timestamp": question.created_at.strftime("%H:%M")}
        )
    return {
        "id": session.id,
        "setup": {
            "type": session.interview_type,
            "targetRole": session.target_role,
            "difficulty": session.difficulty,
            "durationMinutes": session.duration_minutes,
        },
        "status": session.status,
        "messages": messages,
        "currentQuestionIndex": min(next_position + 1, len(prompts)),
        "totalQuestions": len(prompts),
        "startedAt": session.created_at.isoformat(),
    }


@router.post("/interviews", status_code=status.HTTP_201_CREATED)
@router.post("/interview/start", status_code=status.HTTP_201_CREATED, include_in_schema=False)
def start_interview(
    payload: InterviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    session = InterviewSession(
        student_id=user.id,
        interview_type=payload.type,
        target_role=payload.target_role,
        difficulty=payload.difficulty,
        duration_minutes=payload.duration_minutes,
    )
    db.add(session)
    db.flush()
    for index, prompt in enumerate(INTERVIEW_PROMPTS, 1):
        db.add(InterviewQuestion(session_id=session.id, position=index, question_text=prompt))
    db.commit()
    db.refresh(session)
    return interview_payload(db, session)


@router.get("/interviews/{session_id}")
def read_interview(
    session_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    session = db.get(InterviewSession, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only view your own interview sessions.")
    return interview_payload(db, session)


@router.post("/interviews/{session_id}/responses")
@router.post("/interview/{session_id}/respond", include_in_schema=False)
def submit_interview_response(
    session_id: str,
    payload: InterviewResponseCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    session = db.get(InterviewSession, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only respond to your own interview sessions.")
    if session.status != "in_progress":
        raise HTTPException(status_code=409, detail="This interview session is already complete.")
    questions = db.scalars(
        select(InterviewQuestion).where(InterviewQuestion.session_id == session.id)
        .order_by(InterviewQuestion.position)
    ).all()
    existing = db.scalar(select(func.count(InterviewResponse.id)).where(InterviewResponse.session_id == session.id)) or 0
    if existing >= len(questions):
        session.status = "completed"
        db.commit()
        raise HTTPException(status_code=409, detail="All configured interview prompts have been answered.")
    db.add(
        InterviewResponse(
            session_id=session.id,
            question_id=questions[existing].id,
            response_text=payload.user_text.strip(),
        )
    )
    if existing + 1 >= len(questions):
        session.status = "completed"
    db.commit()
    db.refresh(session)
    return interview_payload(db, session)


@router.get("/interviews/{session_id}/feedback")
def interview_feedback(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
):
    session = db.get(InterviewSession, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session.student_id != user.id:
        raise HTTPException(status_code=403, detail="You may only view your own interview sessions.")
    raise HTTPException(
        status_code=503,
        detail="Interview evaluation is unavailable because no evaluation service is configured. Your responses were saved.",
    )


@router.get("/student/analytics/attempts")
def historical_attempts(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    attempts = db.scalars(
        select(AssessmentAttempt).where(AssessmentAttempt.student_id == user.id)
        .order_by(AssessmentAttempt.completed_at.desc())
    ).all()
    result = [
        {
            "id": attempt.id,
            "type": "assessment",
            "title": db.get(Assessment, attempt.assessment_id).title,
            "date": attempt.completed_at.date().isoformat(),
            "scorePercent": attempt.score_percent,
            "status": "Passed" if attempt.score_percent >= 70 else "Needs Practice",
            "detailId": attempt.id,
        }
        for attempt in attempts
    ]
    sessions = db.scalars(
        select(InterviewSession).where(InterviewSession.student_id == user.id, InterviewSession.status == "completed")
    ).all()
    result.extend(
        {
            "id": session.id,
            "type": "interview",
            "title": f"{session.interview_type} Interview",
            "date": session.updated_at.date().isoformat(),
            "scorePercent": None,
            "status": "Needs Practice",
            "detailId": session.id,
        }
        for session in sessions
    )
    return sorted(result, key=lambda row: row["date"], reverse=True)


@router.get("/student/analytics/summary")
def analytics_summary(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))):
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    attempts = db.scalars(
        select(AssessmentAttempt).where(AssessmentAttempt.student_id == user.id)
        .order_by(AssessmentAttempt.completed_at)
    ).all()
    skills = db.execute(
        select(SkillRecord, Topic).join(Topic, Topic.id == SkillRecord.topic_id)
        .join(StudentProfile, StudentProfile.id == SkillRecord.profile_id)
        .where(StudentProfile.user_id == user.id)
    ).all()
    trend = [
        {"month": attempt.completed_at.strftime("%b"), "score": attempt.score_percent}
        for attempt in attempts
    ]
    return {
        "overallReadinessScore": round(sum(skill.mastery_percent for skill, _ in skills) / len(skills)) if skills else 0,
        "totalAttempts": len(attempts),
        "avgScore": round(sum(attempt.score_percent for attempt in attempts) / len(attempts)) if attempts else 0,
        "trendData": trend,
        "topicRadar": [
            {"subject": topic.name, "score": skill.mastery_percent, "fullMark": 100}
            for skill, topic in skills
        ],
    }


@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.scalars(
        select(Notification).where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
    ).all()
    return [
        {
            "id": row.id,
            "title": row.title,
            "message": row.message,
            "timestamp": row.created_at.isoformat(),
            "type": row.notification_type,
            "read": row.read,
            "actionUrl": row.action_url,
        }
        for row in rows
    ]


@router.patch("/notifications/{notification_id}/read")
def read_notification(
    notification_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    notification = db.get(Notification, notification_id)
    if notification is None:
        raise HTTPException(status_code=404, detail="Notification not found.")
    if notification.user_id != user.id:
        raise HTTPException(status_code=403, detail="You may only update your own notifications.")
    notification.read = True
    db.commit()
    return {"id": notification.id, "read": notification.read}


@router.post("/notifications/mark-all-read")
def read_all_notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.scalars(select(Notification).where(Notification.user_id == user.id)).all()
    for notification in rows:
        notification.read = True
    db.commit()
    return list_notifications(db, user)
