# PrepMate AI backend

## PostgreSQL development setup

From the repository root, start the development database:

```powershell
docker compose -f backend/docker-compose.yml up -d postgres
```

In `backend/`, copy `.env.example` to `.env`, set a private `JWT_SECRET_KEY`, then install and initialize:

```powershell
python -m pip install -r requirements.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

The API is served at `http://localhost:8000/api/v1`; OpenAPI docs are at `/api/v1/docs`, health at `/health`, and database readiness at `/ready`. Migrations are required; the application does not create tables at startup.

Run backend and ML tests from the repository root:

```powershell
python -m pytest backend/tests ml/tests -q
```

Demo account passwords are printed by the seed command and are intended only for local development. Replace all credentials and secrets before deployment.

## Job-description skill model

The model package and dataset format are documented in [`../ml/README.md`](../ml/README.md). In the Admin ML page, load the built-in synthetic sample, submit it for training, and use the playground to test job descriptions against editable example skill mastery. The playground calls the same trained model used by student drive analysis and reports real backend errors when no model is ready. Synthetic sample output is clearly marked and is for pipeline demonstrations only; it is not evidence of real-world accuracy. Admins can inspect training stages, holdout evaluation when available, and model version from that page. The mastery target is an explicit policy value, not a model prediction.

Interview feedback scoring is not configured in this backend. The API reports that limitation instead of fabricating AI evaluation results.
