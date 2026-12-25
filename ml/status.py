import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent
ARTIFACTS_DIR = ROOT / "artifacts"
STATUS_PATH = ARTIFACTS_DIR / "training_status.json"
MODEL_PATH = ARTIFACTS_DIR / "skill_extractor.joblib"

INITIAL_STATUS: dict[str, Any] = {
    "name": "Job Description Skill Extractor",
    "status": "awaiting_dataset",
    "stage": "waiting_for_labeled_data",
    "progressPercent": 0,
    "message": "Provide a labeled job-description dataset to train this model.",
    "trainingExamples": 0,
    "skillLabels": 0,
    "datasetSource": None,
    "evaluation": None,
    "modelVersion": None,
    "updatedAt": None,
    "error": None,
}


def read_status() -> dict[str, Any]:
    try:
        value = json.loads(STATUS_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return INITIAL_STATUS.copy()
    return {**INITIAL_STATUS, **value}


def write_status(**values: Any) -> dict[str, Any]:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    state = {
        **read_status(),
        **values,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }
    fd, temp_path = tempfile.mkstemp(prefix="training-status-", suffix=".json", dir=ARTIFACTS_DIR)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(state, file, indent=2)
        os.replace(temp_path, STATUS_PATH)
    finally:
        if os.path.exists(temp_path):
            os.unlink(temp_path)
    return state
