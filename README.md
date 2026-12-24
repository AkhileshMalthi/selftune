# Selftune

Selftune is a self-hosted platform for LoRA fine-tuning (training a small set of extra weights on top of a model) of Hugging Face language models. Users upload a chat dataset, the platform validates it, and a GPU worker trains an adapter on it.

## What it does

- Registers users and issues JWT access and refresh tokens. Passwords are hashed with Argon2.
- Uploads JSONL datasets from the browser straight to MinIO (S3-compatible storage).
- Validates each dataset in a background worker and stores a report.
- Trains a LoRA adapter with `transformers`, `peft` and `trl`, and logs to Weights & Biases.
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
- For training: an NVIDIA GPU and the NVIDIA Container Toolkit
- A Weights & Biases API key for training
- Optional: a ModerateAPI key for the toxicity check

### Configure

```bash
cp .env.example .env
```

Set `SECRET_KEY` in `.env`. Then add these lines, which the example file does not include. They point every service at the same broker and bucket.

```ini
CELERY_BROKER_URL=amqp://guest:guest@rabbitmq:5672//
S3_ENDPOINT_URL=http://minio:9000
S3_BUCKET_NAME=selftune-datasets
S3_BUCKET_DATASETS=selftune-datasets
S3_BUCKET_MODELS=selftune-datasets
```

Also add as needed:

| Variable | Purpose |
| --- | --- |
| `WANDB_API_KEY` | Experiment tracking, required for training |
| `MODERATION_API_KEY` | Toxicity check |
| `TOXICITY_THRESHOLD` | Highest allowed score, default 0.5 |
| `WEBHOOK_SECRET` | Secret for validation reports; change the default |
| `HF_TOKEN` | Gated Hugging Face models |

### Start

With a GPU:

```bash
docker compose up -d --build
```

Without a GPU, start only what upload and validation need:

```bash
docker compose up -d --build frontend backend validation
```

- Web app: `http://localhost:8080`
- API docs: `http://localhost:8000/docs`
- MinIO console: `http://localhost:9001`
- RabbitMQ management: `http://localhost:15672`

`docker-compose.mock.yml` replaces the GPU training worker with a stand-in that only sleeps. The stand-in does not match the backend's task name or table, so it does not complete jobs at present.

### Upload a dataset and train

Create an account in the web app, log in, and upload a `.jsonl` file on the Datasets page. One line looks like this:

```json
{"messages": [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello!"}]}
```

Start training through the API, because the web form does not yet send the fields the API expects. Get a token:

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  --data-urlencode "username=<EMAIL>" --data-urlencode "password=<PASSWORD>"
```

Find the dataset ID and check that its status is `ready`:

```bash
curl http://localhost:8000/api/v1/datasets/ \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

Create the job:

```bash
curl -X POST http://localhost:8000/api/v1/jobs/ \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": 1, "base_model": "HuggingFaceTB/SmolLM-135M", "learning_rate": 0.0002, "num_epochs": 3}'
```

`base_model` takes a Hugging Face model ID for a causal language model. There is no fixed list, and `SmolLM-135M` is a small example. Follow the job with `GET /api/v1/jobs/`.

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

## Project structure

| Folder | Contents |
| --- | --- |
| `backend/` | FastAPI API and its tests |
| `frontend/` | React and Vite web app |
| `validation/` | Dataset validation worker |
| `finetune/` | GPU training worker |
| `mock_finetune/` | Stand-in training worker |
| `docs/` | [Architecture notes](docs/ARCHITECTURE.md), partly out of date |

## Limits

- **Training starts through the API only.** The fine-tune form in the web app does not send the fields the API expects yet.
- **The Jobs page is partly a placeholder.** GPU memory and time left are fixed values, and the Stop button does nothing.
- **The toxicity check is optional.** Without a ModerateAPI key, or if a request fails, rows pass unchecked.
- **Badly formatted rows stay in the training file.** Remove them before training.
- **LoRA settings are fixed.** Rank 8, alpha 16, a 512-token maximum length and batch size 2.
- **Adapters are not evaluated or served.** They are stored in MinIO.
- **For local use only.** The defaults are not safe for a public server.
- **The two workers have no tests.** CI covers only the backend.
