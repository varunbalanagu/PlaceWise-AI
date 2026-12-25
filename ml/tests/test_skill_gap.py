import csv
from pathlib import Path

import pytest

import ml.skill_gap as skill_gap
import ml.status as status
import ml.train as trainer


def isolate_artifacts(monkeypatch, tmp_path):
    artifact_dir = tmp_path / "artifacts"
    model_path = artifact_dir / "skill_extractor.joblib"
    monkeypatch.setattr(status, "ARTIFACTS_DIR", artifact_dir)
    monkeypatch.setattr(status, "STATUS_PATH", artifact_dir / "training_status.json")
    monkeypatch.setattr(status, "MODEL_PATH", model_path)
    monkeypatch.setattr(trainer, "ARTIFACTS_DIR", artifact_dir)
    monkeypatch.setattr(trainer, "MODEL_PATH", model_path)
    monkeypatch.setattr(skill_gap, "MODEL_PATH", model_path)


def test_model_reports_untrained_state_without_artifact(tmp_path, monkeypatch):
    isolate_artifacts(monkeypatch, tmp_path)

    assert skill_gap.model_status()["status"] == "awaiting_dataset"
    with pytest.raises(skill_gap.ModelNotReadyError):
        skill_gap.analyze("A sufficiently long job description.", [])


def test_train_and_analyze_labeled_job_descriptions(tmp_path, monkeypatch):
    isolate_artifacts(monkeypatch, tmp_path)
    dataset_path = tmp_path / "labeled.csv"
    with dataset_path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=["job_description", "required_skills", "data_source"])
        writer.writeheader()
        for index in range(10):
            writer.writerow(
                {
                    "job_description": f"Build Python backend API services with server tooling example {index}.",
                    "required_skills": "Python;Backend",
                    "data_source": "user_supplied",
                }
            )
            writer.writerow(
                {
                    "job_description": f"Build React frontend components with browser UI example {index}.",
                    "required_skills": "React;Frontend",
                    "data_source": "user_supplied",
                }
            )

    result = trainer.train(dataset_path)
    report = skill_gap.analyze(
        "Build a React frontend user interface with browser components.",
        [{"name": "React", "masteryPercent": 40}],
        required_mastery_percent=70,
        prediction_threshold=0.2,
    )

    assert result["status"] == "ready"
    assert result["trainingExamples"] == 20
    assert report["analysisSource"] == "trained_ml_model"
    assert report["datasetSource"] == "user_supplied"
    react_gap = next(skill for skill in report["skillGaps"] if skill["skillName"] == "React")
    assert react_gap["currentPercent"] == 40
    assert react_gap["gapPercent"] == 30
    assert "React" in report["recommendedTestTopics"]


def test_dataset_source_identifies_synthetic_template():
    template = Path(__file__).resolve().parents[1] / "datasets" / "training_template.csv"

    assert skill_gap.dataset_source(template) == "synthetic_demo"


def test_training_rejects_small_dataset_and_records_failure(tmp_path, monkeypatch):
    isolate_artifacts(monkeypatch, tmp_path)
    dataset_path = tmp_path / "small.csv"
    dataset_path.write_text(
        "job_description,required_skills\nOne job description,Python\n",
        encoding="utf-8",
    )

    with pytest.raises(ValueError, match="At least 10"):
        trainer.train(dataset_path)

    assert status.read_status()["status"] == "failed"
