# PrepMate JD skill-gap model

This folder owns the skill extraction model, its dataset contract, training command, and artifacts. The initial implementation is a TF-IDF multi-label logistic-regression classifier. It predicts which **labeled skills** are required by a job description; it does not invent requirements or claim to estimate a skill's mastery level.

## Dataset

Provide a UTF-8 CSV with these required columns:

- `job_description`: complete job description text.
- `required_skills`: canonical skill labels separated by semicolons, or a JSON array of strings.
- `data_source`: optional `synthetic_demo`, `user_supplied`, or `unlabelled` marker. The supplied template uses `synthetic_demo`; those examples are for pipeline/UI testing, not real model evaluation.

Use the blank `datasets/training_template.csv` as a header template. Training requires at least 10 labeled examples, and at least two skill labels represented in at least three examples each. More diverse, reviewed examples are needed for meaningful generalization. Do not put personal information into training data.

## Train and inspect progress

From the repository root, install `ml/requirements.txt` in the same Python environment as the backend, then run:

```powershell
python -m ml.train --dataset "C:\path\to\reviewed-job-descriptions.csv"
```

Training writes live stages to `ml/artifacts/training_status.json`, a fitted artifact to `ml/artifacts/skill_extractor.joblib`, and dataset/version metadata to `ml/artifacts/model_metadata.json`. The administrator ML page reads the status endpoint. Dataset rows are not copied into logs. Admins can also paste the reviewed CSV into the Admin ML page to queue the same training job.

The holdout micro-F1 is shown only when the dataset permits a holdout. A small or unrepresentative holdout is not a production quality guarantee. Training failures and insufficient data are reported explicitly.

## Analysis contract

The backend sends job-description text and the signed-in student's saved skill/mastery records to the model. The model returns skill labels with confidence, current mastery, and skill gaps relative to a transparent configurable mastery policy (default 70%). Assessment recommendations link to existing questions/assessments for the identified gap topics. The mastery target is a policy setting, not a model prediction.

Until a real labeled dataset has been supplied and trained, the status remains **Awaiting dataset** and ML analysis returns unavailable. No synthetic data or fabricated evaluation score is used.
