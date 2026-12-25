import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest
import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.modules["storage"] = MagicMock()

import tasks  # noqa: E402


@pytest.mark.parametrize("line", ["[1]", "5", "null", '"text"'])
def test_json_that_is_not_an_object_is_a_bad_row(line):
    assert tasks._validate_row(line) is False


def test_rejected_report_is_retried(monkeypatch):
    rejected = MagicMock()
    rejected.raise_for_status.side_effect = requests.HTTPError("500")
    monkeypatch.setattr(tasks.requests, "post", MagicMock(return_value=rejected))
    monkeypatch.setattr(tasks, "stream_object_lines", lambda key: iter([]))
    retry = MagicMock(side_effect=RuntimeError("retry requested"))
    monkeypatch.setattr(tasks.validate_dataset_task, "retry", retry)

    with pytest.raises(RuntimeError, match="retry requested"):
        tasks.validate_dataset_task.run({"dataset_id": 1, "s3_key": "data.jsonl"})
