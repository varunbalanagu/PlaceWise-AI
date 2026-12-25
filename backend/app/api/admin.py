import os
import tempfile
from collections import Counter
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.common import question_payload, recommended_tests
from app.db import get_db
from app.models import (
    Application,
    AssessmentAttempt,
    AuditEvent,
    Company,
    DriveRequirement,
    LearningResource,
    ModelVersion,
    PlacementDrive,
    Question,
    RoleAssignment,
    StudentProfile,
    Topic,
    User,
)
from app.schemas import MlPlaygroundAnalyzeRequest, MlTrainingRequest, QuestionCreate, ResourceCreate
from app.security import get_current_user, require_roles
from ml.skill_gap import ModelNotReadyError, analyze as analyze_job_description, model_status
from ml.skill_gap import dataset_source, read_dataset
from ml.status import ARTIFACTS_DIR, ROOT as ML_ROOT, read_status, write_status
from ml.train import train

router = APIRouter(tags=["administration"])


@router.get("/users/me")
def read_me(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "name": user.full_name,
        "role": user.role,
        "createdAt": user.created_at.isoformat(),
        "status": user.status,
        "onboarded": user.onboarded,
    }


@router.get("/users")
def users_list(user: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    rows = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [
        {
            "id": row.id,
            "email": row.email,
            "name": row.full_name,
            "role": row.role,
            "createdAt": row.created_at.isoformat(),
            "status": row.status,
            "onboarded": row.onboarded,
        }
        for row in rows
    ]


@router.patch("/admin/users/{user_id}")
def change_user_status(
    user_id: str,
    payload: dict,
    db: Session = Depends(get_db),
    actor: User = Depends(require_roles("admin")),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.id == actor.id:
        raise HTTPException(status_code=409, detail="You cannot suspend your own administrator account.")
    status_value = payload.get("status")
    if status_value not in {"active", "suspended"}:
        raise HTTPException(status_code=422, detail="status must be active or suspended.")
    user.status = status_value
    db.add(
        AuditEvent(
            actor_id=actor.id,
            action="user.status_changed",
            resource_type="user",
            resource_id=user.id,
            details={"status": status_value},
        )
    )
    db.commit()
    db.refresh(user)
    return [
        {
            "id": user.id,
            "email": user.email,
            "name": user.full_name,
            "role": user.role,
            "createdAt": user.created_at.isoformat(),
            "status": user.status,
            "onboarded": user.onboarded,
        }
    ]


@router.get("/admin/users")
def admin_users(user: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    return users_list(user=user, db=db)


@router.get("/admin/questions")
def admin_questions(
    topic: str | None = None,
    difficulty: str | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    stmt = select(Question, Topic).join(Topic, Topic.id == Question.topic_id)
    if topic:
        stmt = stmt.where(func.lower(Topic.name) == topic.lower())
    if difficulty:
        stmt = stmt.where(func.lower(Question.difficulty) == difficulty.lower())
    rows = db.execute(stmt.order_by(Question.created_at.desc()).limit(limit).offset(offset)).all()
    return [question_payload(question, topic_row, include_answer=True) for question, topic_row in rows]


@router.post("/questions", status_code=status.HTTP_201_CREATED)
@router.post("/admin/questions", status_code=status.HTTP_201_CREATED, include_in_schema=False)
def create_question(
    payload: QuestionCreate,
    db: Session = Depends(get_db),
    actor: User = Depends(require_roles("admin")),
):
    topic = db.scalar(select(Topic).where(Topic.name == payload.topic))
    if topic is None:
        topic = Topic(name=payload.topic, category=payload.category)
        db.add(topic)
        db.flush()
    question = Question(
        topic_id=topic.id,
        category=payload.category,
        difficulty=payload.difficulty,
        stem=payload.stem,
        options=payload.options,
        correct_option_id=payload.correct_option_id,
        explanation=payload.explanation,
        code_snippet=payload.code_snippet,
    )
    db.add(question)
    db.flush()
    db.add(AuditEvent(actor_id=actor.id, action="question.created", resource_type="question", resource_id=question.id))
    db.commit()
    db.refresh(question)
    return question_payload(question, topic, include_answer=True)


@router.get("/admin/resources")
def list_resources(user: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    rows = db.scalars(select(LearningResource).order_by(LearningResource.created_at.desc())).all()
    return [
        {
            "id": row.id,
            "title": row.title,
            "category": row.category,
            "type": row.resource_type,
            "url": row.url,
            "author": row.author,
            "readTimeMinutes": row.read_time_minutes,
            "tags": row.tags,
        }
        for row in rows
    ]


@router.post("/admin/resources", status_code=status.HTTP_201_CREATED)
def add_resource(
    payload: ResourceCreate,
    db: Session = Depends(get_db),
    actor: User = Depends(require_roles("admin")),
):
    resource = LearningResource(
        title=payload.title,
        category=payload.category,
        resource_type=payload.type,
        url=str(payload.url),
        author=payload.author,
        read_time_minutes=payload.read_time_minutes,
        tags=payload.tags,
    )
    db.add(resource)
    db.flush()
    db.add(AuditEvent(actor_id=actor.id, action="resource.created", resource_type="learning_resource", resource_id=resource.id))
    db.commit()
    db.refresh(resource)
    return {
        "id": resource.id,
        "title": resource.title,
        "category": resource.category,
        "type": resource.resource_type,
        "url": resource.url,
        "author": resource.author,
        "readTimeMinutes": resource.read_time_minutes,
        "tags": resource.tags,
    }


@router.get("/admin/ml")
@router.get("/admin/ml-metrics", include_in_schema=False)
def ml_status(user: User = Depends(require_roles("admin")), db: Session = Depends(get_db)):
    versions = db.scalars(select(ModelVersion).order_by(ModelVersion.name)).all()
    return [
        {
            "name": version.name,
            "status": version.status,
            "latencyMs": version.metrics.get("latencyMs"),
            "throughputRpm": version.metrics.get("throughputRpm"),
            "accuracyScore": version.metrics.get("accuracyScore"),
            "version": version.version,
            "lastTrained": version.updated_at.isoformat(),
        }
        for version in versions
    ]


@router.get("/admin/ml/training-status")
def ml_training_status(user: User = Depends(require_roles("admin"))):
    return model_status()


@router.get("/admin/ml/demo-dataset")
def ml_demo_dataset(user: User = Depends(require_roles("admin"))):
    template = ML_ROOT / "datasets" / "training_template.csv"
    try:
        csv_content = template.read_text(encoding="utf-8")
    except OSError as error:
        raise HTTPException(status_code=500, detail="The built-in demo dataset could not be loaded.") from error
    return {"csvContent": csv_content, "datasetSource": "synthetic_demo"}


@router.post("/admin/ml/analyze")
def ml_playground_analyze(
    payload: MlPlaygroundAnalyzeRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
):
    skills = [
        {"name": skill.name, "masteryPercent": skill.mastery_percent}
        for skill in payload.student_skills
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
    return result


@router.post("/admin/ml/train", status_code=status.HTTP_202_ACCEPTED)
def start_ml_training(
    payload: MlTrainingRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
):
    if read_status().get("status") == "training":
        raise HTTPException(status_code=409, detail="A model training job is already in progress.")
    dataset_path = ARTIFACTS_DIR.parent / "datasets" / "uploaded_dataset.csv"
    dataset_path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary_name = tempfile.mkstemp(
        prefix="dataset-upload-",
        suffix=".csv",
        dir=dataset_path.parent,
        text=True,
    )
    temporary_path = Path(temporary_name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="") as temporary_file:
            temporary_file.write(payload.csv_content)
        examples, labels = read_dataset(temporary_path)
        source = dataset_source(temporary_path)
        label_counts = Counter(label for row in labels for label in row)
        trainable_labels = {label for label, count in label_counts.items() if count >= 3}
        if len(examples) < 10 or len(trainable_labels) < 2:
            raise HTTPException(
                status_code=422,
                detail="Provide at least 10 labeled examples and at least two skill labels with 3 or more examples each.",
            )
        os.replace(temporary_path, dataset_path)
    except HTTPException:
        raise
    except (OSError, ValueError) as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    finally:
        if temporary_path.exists():
            temporary_path.unlink()
    write_status(
        status="training",
        stage="queued",
        progressPercent=0,
        message="Dataset accepted. Training will begin shortly.",
        trainingExamples=len(examples),
        skillLabels=len(trainable_labels),
        datasetSource=source,
        error=None,
    )
    background_tasks.add_task(train, dataset_path)
    db.add(
        AuditEvent(
            actor_id=user.id,
            action="ml.training_started",
            resource_type="ml_model",
            details={"trainingExamples": len(examples), "skillLabels": len(trainable_labels)},
        )
    )
    db.commit()
    return {"status": "training", "message": "Dataset accepted and model training was queued."}


@router.get("/admin/audit-logs")
def audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(AuditEvent, User).outerjoin(User, User.id == AuditEvent.actor_id)
        .order_by(AuditEvent.created_at.desc()).limit(limit)
    ).all()
    return [
        {
            "id": event.id,
            "timestamp": event.created_at.isoformat(),
            "userId": event.actor_id or "",
            "userName": actor.full_name if actor else "Deleted user",
            "userRole": actor.role if actor else "admin",
            "action": event.action,
            "ipAddress": "not-recorded",
            "severity": "info",
        }
        for event, actor in rows
    ]


@router.get("/officer/analytics")
def officer_analytics(
    actor: User = Depends(require_roles("officer")), db: Session = Depends(get_db)
):
    drives = db.scalars(select(PlacementDrive).where(PlacementDrive.officer_id == actor.id)).all()
    drive_ids = [drive.id for drive in drives]
    applicant_count = db.scalar(
        select(func.count()).select_from(Application).where(Application.drive_id.in_(drive_ids))
    ) if drive_ids else 0
    return {
        "driveCount": len(drives),
        "activeDriveCount": sum(drive.status == "published" for drive in drives),
        "applicantCount": applicant_count or 0,
    }
