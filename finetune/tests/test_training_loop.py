import json
import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest
from sqlmodel import Session, SQLModel, create_engine

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

for heavy_module in ["torch", "datasets", "transformers", "peft", "trl", "wandb", "boto3", "botocore", "botocore.config"]:
    sys.modules[heavy_module] = MagicMock()


class FakeCeleryApp:
    def task(self, **_options):
        return lambda function: function


sys.modules["collator"] = MagicMock()
sys.modules["worker"] = MagicMock(app=FakeCeleryApp())

import os  # noqa: E402

os.environ["DATABASE_URL"] = "sqlite://"

import training_loop  # noqa: E402
from chat_text import build_training_texts  # noqa: E402
from tables import DatasetRecord, FineTuningJob, TunedModel  # noqa: E402


@pytest.fixture
def database(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path / 'test.db'}")
    SQLModel.metadata.create_all(engine)
    monkeypatch.setattr(training_loop, "engine", engine)
    with Session(engine) as session:
        session.add(DatasetRecord(id=1, s3_key="data.jsonl"))
        for job_id in (1, 2):
            session.add(FineTuningJob(id=job_id, user_id=1, dataset_id=1, base_model="tiny", learning_rate=0.1, num_epochs=1, status="queued"))
        session.commit()
    return engine


def test_one_worker_process_completes_two_jobs(database, monkeypatch):
    monkeypatch.setattr(training_loop, "download_dataset_from_s3", lambda key, path: Path(path).write_text(""))

    training_loop.train_model_task(None, 1)
    training_loop.train_model_task(None, 2)

    with Session(database) as session:
        for job_id in (1, 2):
            job = session.get(FineTuningJob, job_id)
            assert job.status == "completed"
            assert job.completed_at is not None
        assert session.get(TunedModel, 2) is not None


def test_training_text_ends_each_row_and_skips_bad_lines(tmp_path):
    good_row = {"messages": [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"}]}
    path = tmp_path / "data.jsonl"
    path.write_text("\n".join(["not json", "[1]", '{"messages": []}', json.dumps(good_row)]))

    assert build_training_texts(str(path), "<eos>") == ["<|user|>\nHi\n<|assistant|>\nHello\n<eos>"]
