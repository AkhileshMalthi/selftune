import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.modules["storage"] = MagicMock()

import tasks  # noqa: E402


@pytest.mark.parametrize("line", ["[1]", "5", "null", '"text"'])
def test_json_that_is_not_an_object_is_a_bad_row(line):
    assert tasks._validate_row(line) is False
