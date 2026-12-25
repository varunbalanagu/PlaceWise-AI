from __future__ import annotations

import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import MultiLabelBinarizer

from ml.skill_gap import dataset_source, read_dataset
from ml.status import ARTIFACTS_DIR, MODEL_PATH, write_status

MIN_EXAMPLES = 10
MIN_LABEL_SUPPORT = 3


def train(dataset_path: Path) -> dict:
    write_status(
        status="training",
        stage="validating_dataset",
        progressPercent=5,
        message="Validating labeled job-description examples.",
        error=None,
    )
    try:
        texts, raw_labels = read_dataset(dataset_path)
        source = dataset_source(dataset_path)
        if len(texts) < MIN_EXAMPLES:
            raise ValueError(f"At least {MIN_EXAMPLES} labeled examples are required; found {len(texts)}.")
        counts: dict[str, int] = {}
        for row in raw_labels:
            for label in row:
                counts[label] = counts.get(label, 0) + 1
        usable_labels = sorted(label for label, count in counts.items() if count >= MIN_LABEL_SUPPORT)
        if len(usable_labels) < 2:
            raise ValueError(
                f"At least two skills with {MIN_LABEL_SUPPORT} or more examples each are required."
            )
        usable_set = set(usable_labels)
        labels = [[label for label in row if label in usable_set] for row in raw_labels]
        keep = [index for index, row in enumerate(labels) if row]
        texts = [texts[index] for index in keep]
        labels = [labels[index] for index in keep]

        write_status(
            status="training",
            stage="vectorizing_job_descriptions",
            progressPercent=20,
            message="Converting job-description text into TF-IDF features.",
            trainingExamples=len(texts),
            skillLabels=len(usable_labels),
            datasetSource=source,
        )
        encoder = MultiLabelBinarizer(classes=usable_labels)
        targets = encoder.fit_transform(labels)
        vectorizer = TfidfVectorizer(
            lowercase=True,
            ngram_range=(1, 2),
            max_features=20000,
            strip_accents="unicode",
            sublinear_tf=True,
        )
        features = vectorizer.fit_transform(texts)

        # Reserve one example per label for evaluation when the dataset supports it.
        validation_indices: set[int] = set()
        for label_index, label in enumerate(usable_labels):
            matching = [
                index for index, row in enumerate(labels)
                if label in row and sum(label in other for other in labels) >= 4
            ]
            if matching:
                validation_indices.add(matching[-1])
        train_indices = [
            index for index in range(len(texts))
            if index not in validation_indices and targets[index].sum() > 0
        ]
        if len(train_indices) < 4:
            validation_indices.clear()
            train_indices = list(range(len(texts)))
        if validation_indices and not all(
            any(targets[index, label_index] for index in train_indices)
            for label_index in range(len(usable_labels))
        ):
            validation_indices.clear()
            train_indices = list(range(len(texts)))

        write_status(
            status="training",
            stage="fitting_skill_classifier",
            progressPercent=45,
            message="Fitting the multi-label skill classifier.",
            trainingExamples=len(train_indices),
            skillLabels=len(usable_labels),
        )
        classifier = OneVsRestClassifier(
            LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)
        )
        classifier.fit(features[train_indices], targets[train_indices])

        evaluation = None
        if validation_indices:
            write_status(
                status="training",
                stage="evaluating_holdout",
                progressPercent=75,
                message="Evaluating predictions against held-out labeled examples.",
            )
            test_indices = sorted(validation_indices)
            predictions = classifier.predict(features[test_indices])
            evaluation = {
                "metric": "micro_f1",
                "value": round(float(f1_score(targets[test_indices], predictions, average="micro", zero_division=0)), 4),
                "holdoutExamples": len(test_indices),
                "note": "Small holdout; treat as an initial evaluation, not a production quality guarantee.",
            }
        else:
            write_status(
                status="training",
                stage="evaluation_skipped",
                progressPercent=75,
                message="Model fitted; not enough examples per label to reserve a holdout set.",
            )

        digest = hashlib.sha256(dataset_path.read_bytes()).hexdigest()[:12]
        model_version = f"tfidf-logreg-{digest}"
        model = {
            "vectorizer": vectorizer,
            "classifier": classifier,
            "labels": usable_labels,
            "model_version": model_version,
            "prediction_threshold": 0.35,
            "dataset_examples": len(texts),
            "dataset_source": source,
        }
        ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
        joblib.dump(model, MODEL_PATH)
        metadata_path = ARTIFACTS_DIR / "model_metadata.json"
        metadata_path.write_text(
            json.dumps(
                {
                    "modelVersion": model_version,
                    "datasetSha256": hashlib.sha256(dataset_path.read_bytes()).hexdigest(),
                    "trainingExamples": len(texts),
                    "datasetSource": source,
                    "skillLabels": usable_labels,
                    "evaluation": evaluation,
                    "trainedAt": datetime.now(timezone.utc).isoformat(),
                },
                indent=2,
            ),
            encoding="utf-8",
        )
        return write_status(
            status="ready",
            stage="complete",
            progressPercent=100,
            message="Model training completed. Review the holdout metric before production use.",
            trainingExamples=len(texts),
            skillLabels=len(usable_labels),
            datasetSource=source,
            evaluation=evaluation,
            modelVersion=model_version,
            error=None,
        )
    except Exception as error:
        write_status(
            status="failed",
            stage="failed",
            progressPercent=0,
            message="Training failed. Review the error and correct the dataset before retrying.",
            error=str(error),
        )
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the PrepMate JD skill-extraction model.")
    parser.add_argument("--dataset", required=True, type=Path, help="Labeled CSV dataset path.")
    args = parser.parse_args()
    print(json.dumps(train(args.dataset), indent=2))


if __name__ == "__main__":
    main()
