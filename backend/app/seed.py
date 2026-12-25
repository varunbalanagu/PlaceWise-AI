from datetime import date, timedelta

from sqlalchemy import select

from app.db import SessionLocal
from app.models import (
    Assessment,
    AssessmentQuestion,
    Company,
    DriveRequirement,
    LearningResource,
    PlacementDrive,
    Question,
    RoleAssignment,
    SkillRecord,
    StudentProfile,
    StudyPlan,
    StudyTask,
    Topic,
    User,
)
from app.security import hash_password

DEMO_PASSWORD = "DemoPass123!"

TOPIC_DATA = [
    ("Data Structures & Algorithms", "DSA"),
    ("Dynamic Programming", "DSA"),
    ("System Design Primitives", "System Design"),
    ("Quantitative Aptitude", "Aptitude"),
    ("Core CS Fundamentals", "Core CS"),
]

QUESTION_DATA = [
    {
        "topic": "Data Structures & Algorithms",
        "category": "DSA",
        "difficulty": "Easy",
        "stem": "Which data structure provides average O(1) lookup by key?",
        "options": [
            {"id": "opt-a", "text": "A hash table"},
            {"id": "opt-b", "text": "A linked list"},
            {"id": "opt-c", "text": "A binary heap"},
            {"id": "opt-d", "text": "A stack"},
        ],
        "answer": "opt-a",
        "explanation": "A hash table provides average constant-time lookup when the hash function distributes keys well.",
    },
    {
        "topic": "Dynamic Programming",
        "category": "DSA",
        "difficulty": "Medium",
        "stem": "What is the key idea behind memoization?",
        "options": [
            {"id": "opt-a", "text": "Sort every input before processing"},
            {"id": "opt-b", "text": "Cache results of previously solved subproblems"},
            {"id": "opt-c", "text": "Replace recursion with a queue"},
            {"id": "opt-d", "text": "Randomize the state transitions"},
        ],
        "answer": "opt-b",
        "explanation": "Memoization stores solved subproblem results to avoid repeating the same work.",
    },
    {
        "topic": "System Design Primitives",
        "category": "System Design",
        "difficulty": "Medium",
        "stem": "Which component is commonly used to distribute requests across healthy service instances?",
        "options": [
            {"id": "opt-a", "text": "Load balancer"},
            {"id": "opt-b", "text": "Compiler"},
            {"id": "opt-c", "text": "Schema registry"},
            {"id": "opt-d", "text": "Local cache only"},
        ],
        "answer": "opt-a",
        "explanation": "A load balancer directs traffic across available instances and can remove unhealthy targets.",
    },
    {
        "topic": "Quantitative Aptitude",
        "category": "Aptitude",
        "difficulty": "Easy",
        "stem": "A value increases from 80 to 100. What is the percentage increase?",
        "options": [
            {"id": "opt-a", "text": "20%"},
            {"id": "opt-b", "text": "25%"},
            {"id": "opt-c", "text": "30%"},
            {"id": "opt-d", "text": "40%"},
        ],
        "answer": "opt-b",
        "explanation": "The increase is 20; 20 divided by the original value 80 equals 25%.",
    },
    {
        "topic": "Core CS Fundamentals",
        "category": "Core CS",
        "difficulty": "Hard",
        "stem": "Which isolation property prevents dirty reads in a transaction?",
        "options": [
            {"id": "opt-a", "text": "Atomicity"},
            {"id": "opt-b", "text": "Read committed"},
            {"id": "opt-c", "text": "Eventual consistency"},
            {"id": "opt-d", "text": "Sharding"},
        ],
        "answer": "opt-b",
        "explanation": "Read committed isolation prevents a transaction from reading uncommitted changes.",
    },
]


def main() -> None:
    with SessionLocal.begin() as db:
        topics: dict[str, Topic] = {}
        for name, category in TOPIC_DATA:
            topic = db.scalar(select(Topic).where(Topic.name == name))
            if topic is None:
                topic = Topic(name=name, category=category)
                db.add(topic)
                db.flush()
            topics[name] = topic

        users: dict[str, User] = {}
        for role, name in [
            ("student", "Alex Rivera"),
            ("officer", "Jordan Lee"),
            ("admin", "Casey Morgan"),
        ]:
            email = f"{role}@prepmate.ai"
            user = db.scalar(select(User).where(User.email == email))
            if user is None:
                user = User(email=email, full_name=name, password_hash=hash_password(DEMO_PASSWORD), role=role)
                db.add(user)
                db.flush()
                db.add(RoleAssignment(user_id=user.id, role=role))
            users[role] = user

        profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == users["student"].id))
        if profile is None:
            profile = StudentProfile(
                user_id=users["student"].id,
                cgpa=8.4,
                branch="Computer Science",
                graduation_year=date.today().year + 1,
                backlogs=0,
                target_companies=["Nexus Tech Global", "Cedar Labs"],
            )
            db.add(profile)
            db.flush()
        for topic_name, mastery in [
            ("Data Structures & Algorithms", 68),
            ("Dynamic Programming", 52),
            ("System Design Primitives", 60),
            ("Quantitative Aptitude", 78),
            ("Core CS Fundamentals", 74),
        ]:
            existing = db.scalar(
                select(SkillRecord).where(
                    SkillRecord.profile_id == profile.id, SkillRecord.topic_id == topics[topic_name].id
                )
            )
            if existing is None:
                db.add(
                    SkillRecord(
                        profile_id=profile.id,
                        topic_id=topics[topic_name].id,
                        mastery_percent=mastery,
                        verified=True,
                    )
                )

        question_ids: list[str] = []
        for item in QUESTION_DATA:
            question = db.scalar(select(Question).where(Question.stem == item["stem"]))
            if question is None:
                question = Question(
                    topic_id=topics[item["topic"]].id,
                    category=item["category"],
                    difficulty=item["difficulty"],
                    stem=item["stem"],
                    options=item["options"],
                    correct_option_id=item["answer"],
                    explanation=item["explanation"],
                )
                db.add(question)
                db.flush()
            question_ids.append(question.id)

        assessment = db.get(Assessment, "diag-full-01")
        if assessment is None:
            assessment = Assessment(
                id="diag-full-01",
                title="PrepMate Placement Readiness Diagnostic",
                duration_minutes=45,
                active=True,
            )
            db.add(assessment)
            db.flush()
        for index, question_id in enumerate(question_ids, 1):
            exists = db.scalar(
                select(AssessmentQuestion.id).where(
                    AssessmentQuestion.assessment_id == assessment.id,
                    AssessmentQuestion.question_id == question_id,
                )
            )
            if exists is None:
                db.add(AssessmentQuestion(assessment_id=assessment.id, question_id=question_id, position=index))

        company = db.scalar(select(Company).where(Company.name == "Nexus Tech Global"))
        if company is None:
            company = Company(name="Nexus Tech Global", logo_url=None)
            db.add(company)
            db.flush()
        drive = db.scalar(
            select(PlacementDrive).where(
                PlacementDrive.company_id == company.id,
                PlacementDrive.role_title == "Graduate Software Engineer",
            )
        )
        if drive is None:
            drive = PlacementDrive(
                company_id=company.id,
                officer_id=users["officer"].id,
                role_title="Graduate Software Engineer",
                ctc_lpa=18,
                location="Bengaluru / Hybrid",
                drive_date=date.today() + timedelta(days=30),
                application_deadline=date.today() + timedelta(days=20),
                status="published",
                min_cgpa=7.0,
                max_backlogs=0,
                eligible_branches=["Computer Science", "Information Technology"],
                description="Fictional campus opportunity for early-career software engineers.",
                selection_process=["Online Assessment", "Technical Interview", "HR Conversation"],
            )
            db.add(drive)
            db.flush()
            db.add(
                DriveRequirement(
                    drive_id=drive.id,
                    topic_id=topics["Data Structures & Algorithms"].id,
                    min_mastery_percent=75,
                )
            )
            db.add(
                DriveRequirement(
                    drive_id=drive.id,
                    topic_id=topics["System Design Primitives"].id,
                    min_mastery_percent=65,
                )
            )

        if not db.scalar(select(LearningResource.id).where(LearningResource.title == "DSA Revision Notes")):
            db.add(
                LearningResource(
                    title="DSA Revision Notes",
                    category="Data Structures & Algorithms",
                    resource_type="Article",
                    url="https://example.org/prepmate/dsa-revision",
                    author="PrepMate Learning Team",
                    read_time_minutes=12,
                    tags=["fictional-demo", "dsa"],
                )
            )
        if not db.scalar(select(StudyPlan.id).where(StudyPlan.student_id == users["student"].id)):
            plan = StudyPlan(student_id=users["student"].id)
            db.add(plan)
            db.flush()
            db.add_all(
                [
                    StudyTask(
                        plan_id=plan.id,
                        title="Review dynamic programming fundamentals",
                        category="DSA",
                        estimated_minutes=30,
                        due_date=date.today(),
                        priority="High",
                    ),
                    StudyTask(
                        plan_id=plan.id,
                        title="Solve two array and hashing practice questions",
                        category="DSA",
                        estimated_minutes=25,
                        due_date=date.today() + timedelta(days=1),
                        priority="Medium",
                    ),
                ]
            )
    print("Development seed complete. Demo accounts use DemoPass123! (fictional data only).")


if __name__ == "__main__":
    main()
