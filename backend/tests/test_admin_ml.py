import csv
import io

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import models
from app.api import admin as admin_api
from app.db import Base, get_db
from app.main import app
from app.models import Question, Topic, User
from app.security import create_access_token, hash_password
from app.api import student as student_api


def build_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    test_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_db():
        with test_session() as db:
            yield db

    app.dependency_overrides[get_db] = override_db
    with test_session.begin() as db:
        admin = User(
            email="model-admin@example.test",
            full_name="Test Admin",
            password_hash=hash_password("test-password-123"),
            role="admin",
        )
        student = User(
            email="model-student@example.test",
            full_name="Test Student",
            password_hash=hash_password("test-password-123"),
            role="student",
        )
        db.add_all([admin, student])
        db.flush()
        admin_token = create_access_token(admin)
        student_token = create_access_token(student)
    return TestClient(app), engine, admin_token, student_token


def test_training_status_is_admin_only():
    client, engine, _, student_token = build_client()
    try:
        assert client.get("/api/v1/admin/ml/training-status").status_code == 401
        response = client.get(
            "/api/v1/admin/ml/training-status",
            headers={"Authorization": f"Bearer {student_token}"},
        )
        assert response.status_code == 403
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_admin_ml_playground_uses_submitted_skills_and_rejects_student_access(monkeypatch):
    client, engine, admin_token, student_token = build_client()
    captured = {}

    def fake_analyze(description, skills, required_mastery_percent):
        captured.update(
            description=description,
            skills=skills,
            required_mastery_percent=required_mastery_percent,
        )
        return {
            "modelVersion": "test-version",
            "datasetSource": "synthetic_demo",
            "analysisSource": "trained_ml_model",
            "requiredMasteryPolicyPercent": required_mastery_percent,
            "readinessPercentage": 35,
            "skillGaps": [],
            "recommendedTestTopics": ["System Design Primitives"],
            "message": None,
        }

    monkeypatch.setattr(admin_api, "analyze_job_description", fake_analyze)
    payload = {
        "jobDescription": "Design a distributed backend with queues, caches, and reliable storage.",
        "requiredMasteryPercent": 75,
        "studentSkills": [{"name": "System Design Primitives", "masteryPercent": 35}],
    }

    try:
        forbidden = client.post(
            "/api/v1/admin/ml/analyze",
            json=payload,
            headers={"Authorization": f"Bearer {student_token}"},
        )
        assert forbidden.status_code == 403

        response = client.post(
            "/api/v1/admin/ml/analyze",
            json=payload,
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 200
        assert captured["skills"] == [{"name": "System Design Primitives", "masteryPercent": 35}]
        assert captured["required_mastery_percent"] == 75
        assert response.json()["datasetSource"] == "synthetic_demo"
        assert response.json()["recommendedTests"][0]["available"] is False
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_admin_can_submit_labeled_csv_for_training(tmp_path, monkeypatch):
    client, engine, admin_token, _ = build_client()
    artifact_dir = tmp_path / "artifacts"
    monkeypatch.setattr(admin_api, "ARTIFACTS_DIR", artifact_dir)
    monkeypatch.setattr(admin_api, "read_status", lambda: {"status": "awaiting_dataset"})
    monkeypatch.setattr(admin_api, "write_status", lambda **values: values)
    monkeypatch.setattr(admin_api, "train", lambda dataset_path: {"status": "ready"})

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["job_description", "required_skills"])
    for index in range(10):
        writer.writerow([f"Python backend engineer example {index}", "Python;Backend"])

    try:
        response = client.post(
            "/api/v1/admin/ml/train",
            json={"csvContent": output.getvalue()},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert response.status_code == 202
        assert response.json()["status"] == "training"
        assert (tmp_path / "datasets" / "uploaded_dataset.csv").is_file()
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_student_gap_analysis_can_create_saved_assessment(monkeypatch):
    client, engine, _, student_token = build_client()
    session_factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with session_factory.begin() as db:
        topic = Topic(name="React", category="Web Tech")
        db.add(topic)
        db.flush()
        db.add(
            Question(
                topic_id=topic.id,
                category="Frontend",
                difficulty="medium",
                stem="What is React state?",
                options=[
                    {"id": "a", "text": "A component memory feature"},
                    {"id": "b", "text": "A database"},
                ],
                correct_option_id="a",
                explanation="State stores component-local data.",
                active=True,
            )
        )

    def fake_analyze(description, skills, required_mastery_percent):
        return {
            "modelVersion": "test-version",
            "datasetSource": "user_supplied",
            "analysisSource": "trained_ml_model",
            "requiredMasteryPolicyPercent": required_mastery_percent,
            "readinessPercentage": 40,
            "skillGaps": [
                {
                    "skillName": "React",
                    "requiredPercent": required_mastery_percent,
                    "currentPercent": 40,
                    "gapPercent": 30,
                    "confidence": 0.9,
                    "status": "critical_gap",
                }
            ],
            "recommendedTestTopics": ["React"],
            "message": None,
        }

    monkeypatch.setattr(student_api, "analyze_job_description", fake_analyze)
    try:
        response = client.post(
            "/api/v1/skill-gap/create-assessment",
            json={
                "jobDescription": "Build a React frontend with reusable components and state.",
                "requiredMasteryPercent": 70,
            },
            headers={"Authorization": f"Bearer {student_token}"},
        )
        assert response.status_code == 201
        generated = response.json()["generatedAssessment"]
        assert generated["questionCount"] == 1
        assert generated["topicsCovered"] == ["React"]

        assessment = client.get(
            f"/api/v1/assessments/{generated['id']}",
            headers={"Authorization": f"Bearer {student_token}"},
        )
        assert assessment.status_code == 200
        assert assessment.json()["totalQuestions"] == 1
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
