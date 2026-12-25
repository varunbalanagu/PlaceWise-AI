from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from ml.status import MODEL_PATH, read_status


class ModelNotReadyError(RuntimeError):
    pass


def load_model() -> dict[str, Any]:
    if not MODEL_PATH.is_file():
        raise ModelNotReadyError("Skill-gap model has not been trained. Provide labeled data and train the model first.")
    try:
        import joblib

        model = joblib.load(MODEL_PATH)
    except (ImportError, OSError, ValueError) as error:
        raise ModelNotReadyError("The trained model artifact could not be loaded.") from error
    return model


def model_status() -> dict[str, Any]:
    status = read_status()
    status["artifactAvailable"] = MODEL_PATH.is_file()
    return status


def analyze(
    job_description: str,
    student_skills: list[dict[str, Any]],
    required_mastery_percent: int = 70,
    prediction_threshold: float = 0.35,
) -> dict[str, Any]:
    if not 0 <= required_mastery_percent <= 100:
        raise ValueError("required_mastery_percent must be between 0 and 100.")
    if not job_description.strip():
        raise ValueError("job_description cannot be empty.")
    model_data = load_model()
    classifier = model_data["classifier"]
    vectorizer = model_data["vectorizer"]
    labels: list[str] = model_data["labels"]
    probabilities = classifier.predict_proba(vectorizer.transform([job_description]))[0]
    required = [
        {"name": label, "confidence": round(float(probability), 4)}
        for label, probability in zip(labels, probabilities)
        if probability >= prediction_threshold
    ]
    if not required and len(probabilities):
        best_index = int(probabilities.argmax())
        if probabilities[best_index] >= prediction_threshold / 2:
            required.append(
                {"name": labels[best_index], "confidence": round(float(probabilities[best_index]), 4)}
            )

    student_mastery = {
        str(skill["name"]).strip().casefold(): int(skill["masteryPercent"])
        for skill in student_skills
        if skill.get("name") and isinstance(skill.get("masteryPercent"), int)
    }
    skill_gaps = []
    for requirement in required:
        name = requirement["name"]
        current = student_mastery.get(name.casefold(), 0)
        gap = max(0, required_mastery_percent - current)
        skill_gaps.append(
            {
                "skillName": name,
                "requiredPercent": required_mastery_percent,
                "currentPercent": current,
                "gapPercent": gap,
                "confidence": requirement["confidence"],
                "status": "proficient" if gap == 0 else "critical_gap" if gap > 15 else "needs_improvement",
            }
        )
    readiness = round(
        sum(item["currentPercent"] for item in skill_gaps) / len(skill_gaps)
    ) if skill_gaps else None
    return {
        "modelVersion": model_data["model_version"],
        "datasetSource": model_data.get("dataset_source", "unlabelled"),
        "analysisSource": "trained_ml_model",
        "requiredMasteryPolicyPercent": required_mastery_percent,
        "readinessPercentage": readiness,
        "skillGaps": skill_gaps,
        "recommendedTestTopics": [item["skillName"] for item in skill_gaps if item["gapPercent"] > 0],
        "message": None if skill_gaps else "The model did not identify skills above its configured confidence threshold.",
    }


def read_dataset(path: Path) -> tuple[list[str], list[list[str]]]:
    import csv

    texts: list[str] = []
    labels: list[list[str]] = []
    with path.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        if not reader.fieldnames or not {"job_description", "required_skills"}.issubset(reader.fieldnames):
            raise ValueError("Dataset must contain job_description and required_skills columns.")
        for row_number, row in enumerate(reader, 2):
            description = (row.get("job_description") or "").strip()
            raw_labels = (row.get("required_skills") or "").strip()
            if not description or not raw_labels:
                raise ValueError(f"Dataset row {row_number} needs both a job description and skill labels.")
            if raw_labels.startswith("["):
                parsed = json.loads(raw_labels)
                if not isinstance(parsed, list) or not all(isinstance(item, str) for item in parsed):
                    raise ValueError(f"Dataset row {row_number} required_skills must be a list of strings.")
                row_labels = parsed
            else:
                row_labels = raw_labels.split(";")
            clean_labels = sorted({item.strip() for item in row_labels if item.strip()})
            if not clean_labels:
                raise ValueError(f"Dataset row {row_number} must include at least one skill label.")
            texts.append(description)
            labels.append(clean_labels)
    return texts, labels


def dataset_source(path: Path) -> str:
    import csv

    with path.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        if not reader.fieldnames or "data_source" not in reader.fieldnames:
            return "unlabelled"
        sources = {
            (row.get("data_source") or "unlabelled").strip().lower() or "unlabelled"
            for row in reader
        }
    if not sources:
        return "unlabelled"
    if not sources.issubset({"synthetic_demo", "user_supplied", "unlabelled"}):
        raise ValueError("data_source must be synthetic_demo, user_supplied, or unlabelled.")
    return next(iter(sources)) if len(sources) == 1 else "mixed"
