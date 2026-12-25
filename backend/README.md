# selftune — Backend

FastAPI backend for the selftune self-service LLM fine-tuning platform.

API for accounts, dataset uploads, training jobs and tuned models. Setup for the whole stack is in the [root README](../README.md).

Interactive docs: `http://localhost:8000/docs`

## Run only the backend

Needs Python 3.12+ and [uv](https://docs.astral.sh/uv/). Uploads and jobs also need MinIO and RabbitMQ.

```bash
uv sync
uv run uvicorn app.main:app --reload
uv run pytest tests/ -v
```
