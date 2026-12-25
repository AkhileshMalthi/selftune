# Selftune

Selftune is a self-hosted platform for LoRA fine-tuning (training a small set of extra weights on top of a model) of Hugging Face language models. Users upload a chat dataset, the platform validates it, and a worker trains an adapter on it.

## What it does

- Registers users and issues JWT access and refresh tokens. Passwords are hashed with Argon2.
- Uploads JSONL datasets from the browser straight to MinIO (S3-compatible storage).
- Validates each dataset in a background worker and stores a report.
- Trains a LoRA adapter with `transformers`, `peft` and `trl`, and can log to Weights & Biases.
- Saves the adapter files to MinIO and records the result in PostgreSQL.

## How it works

The stack is a React web app, a FastAPI backend, PostgreSQL, MinIO, RabbitMQ and two Celery workers (processes that run queued tasks).

1. The web app asks the API for a presigned URL (a temporary upload link) and uploads the file to MinIO. Files of 100 MB or more use a multipart upload.
2. The API records the dataset as `processing` and queues a validation task.
3. The validation worker reads the file, runs the checks below, and posts the report to a webhook on the API.
4. The API marks the dataset `ready` or `failed`.
5. A client creates a job for a `ready` dataset. The API queues it on the `training` queue.
6. The training worker downloads the dataset and base model, trains, uploads the adapter and marks the job `completed` or `failed`.

The validation checks, in order:

| Check | What it does | Effect |
| --- | --- | --- |
| Format | Each line must be JSON with a non-empty `messages` list. Each message needs a `system`, `user` or `assistant` role and text `content`. | Counts bad rows. Fails only if no row is valid. |
| Tokens | Counts tokens of each valid line with `tiktoken` (`cl100k_base`). | Reports maximum and average. No limit. |
| Duplicates | Looks for identical lines. | Any duplicate fails the dataset. |
| Toxicity | Sends the first 200 valid rows to ModerateAPI. | Fails if the highest score is above the threshold (default 0.5). |

## Design decisions

- **Direct uploads.** Dataset bytes go from the browser to MinIO, not through the API.
- **Separate training container.** It has its own queue, runs one job at a time and keeps the heavy ML dependencies out of the API.
- **Validation without database access.** The validation worker reports over HTTP with a shared secret, and the API writes the result.
- **Training gated on validation.** The API rejects a job unless the dataset is `ready`.

## Run it locally

### Prerequisites

- Docker with Docker Compose
- Optional: an NVIDIA GPU with the NVIDIA Container Toolkit
- Optional: a Weights & Biases key (training charts) and a ModerateAPI key (toxicity check)

### Configure

```bash
cp .env.example .env
```

Set `SECRET_KEY` and `WEBHOOK_SECRET` in `.env`.

### Start

On CPU:

```bash
docker compose up -d --build
```

With an NVIDIA GPU:

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

- Web app: `http://localhost:8080`
- API docs: `http://localhost:8000/docs`
- MinIO console: `http://localhost:9001`
- RabbitMQ management: `http://localhost:15672`

### Upload a dataset and train

1. Create an account and log in.
2. On the Datasets page, upload a `.jsonl` file. One line looks like this:

   ```json
   {"messages": [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello!"}]}
   ```

3. When the dataset shows as passed, open Fine-Tune and submit a job.
4. Follow it on the Jobs page. The result appears in the Model Registry.

### Tests

Backend tests use an in-memory SQLite database. They need Python 3.12 or later and [uv](https://docs.astral.sh/uv/).

```bash
cd backend
uv sync
uv run pytest tests/ -v
```

Frontend tests use Vitest with a mocked API:

```bash
cd frontend
npm ci
npm test
```

Worker tests run from the repository root:

```bash
uv run --no-project --python 3.10 --with-requirements validation/requirements.txt --with pytest pytest validation/tests
uv run --no-project --python 3.10 --with sqlmodel==0.0.16 --with SQLAlchemy==2.0.28 --with pytest pytest finetune/tests
```

## Project structure

| Folder | Contents |
| --- | --- |
| `backend/` | FastAPI API and its tests |
| `frontend/` | React and Vite web app |
| `validation/` | Dataset validation worker |
| `finetune/` | Training worker |
| `docs/` | [Architecture notes](docs/ARCHITECTURE.md) |

## Limits

- **For local use only.** The defaults are not safe for a public server.
- **The web app offers two small base models.** The API accepts any Hugging Face causal language model that needs no custom code.
- **The toxicity check is optional.** Without a ModerateAPI key, or if a request fails, rows pass unchecked.
- **LoRA settings are fixed.** Rank 8, alpha 16, a 512-token maximum length and batch size 2.
- **Adapters are not evaluated or served.** They are stored in MinIO.
- **No live training metrics or job cancel.**
- **No database migrations.** A change to a table needs a fresh database.
- **Upload keys are not checked against the user.**
