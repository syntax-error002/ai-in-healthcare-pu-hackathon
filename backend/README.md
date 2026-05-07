# CropDoctor Backend

FastAPI service for crop leaf diagnosis.

## Local Run

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Health check:

```text
GET /health
```

Diagnosis:

```text
POST /diagnose
multipart/form-data file=<image>
```

## Render

This repo includes `render.yaml`, so Render can deploy it as a Blueprint.

Manual Render settings:

```text
Runtime: Python
Build Command: pip install -r backend/requirements.txt
Start Command: uvicorn backend.main:app --host 0.0.0.0 --port $PORT
Health Check Path: /health
```

Environment variables:

```text
PYTHON_VERSION=3.12.8
MAX_UPLOAD_MB=8
CORS_ORIGINS=*
```
