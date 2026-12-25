from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Assessment, AssessmentQuestion, Question, Topic


def topic_by_name(db: Session, name: str) -> Topic:
    topic = db.scalar(select(Topic).where(Topic.name == name))
    if topic is None:
        raise HTTPException(status_code=422, detail=f"Unknown topic: {name}")
    return topic


def user_payload(user) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "name": user.full_name,
        "role": user.role,
        "createdAt": user.created_at.isoformat(),
        "status": user.status,
        "onboarded": user.onboarded,
    }


def question_payload(question, topic: Topic, include_answer: bool = False) -> dict:
    return {
        "id": question.id,
        "topic": topic.name,
        "category": question.category,
        "difficulty": question.difficulty,
        "stem": question.stem,
        "options": question.options,
        "correctOptionId": question.correct_option_id if include_answer else "",
        "explanation": question.explanation,
        "codeSnippet": question.code_snippet,
    }


def recommended_tests(db: Session, skill_names: list[str]) -> list[dict]:
    recommendations = []
    for skill_name in skill_names:
        topic = db.scalar(select(Topic).where(Topic.name == skill_name))
        if topic is None:
            recommendations.append(
                {"topic": skill_name, "questionCount": 0, "assessments": [], "available": False}
            )
            continue
        question_count = db.scalar(
            select(func.count(Question.id)).where(Question.topic_id == topic.id, Question.active.is_(True))
        ) or 0
        assessments = db.execute(
            select(Assessment.id, Assessment.title)
            .join(AssessmentQuestion, AssessmentQuestion.assessment_id == Assessment.id)
            .join(Question, Question.id == AssessmentQuestion.question_id)
            .where(Question.topic_id == topic.id, Assessment.active.is_(True))
            .distinct()
        ).all()
        recommendations.append(
            {
                "topic": skill_name,
                "questionCount": question_count,
                "assessments": [{"id": item.id, "title": item.title} for item in assessments],
                "available": question_count > 0,
            }
        )
    return recommendations
