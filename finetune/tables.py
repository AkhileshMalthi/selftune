from datetime import datetime, timezone

from sqlmodel import Field, SQLModel


class FineTuningJob(SQLModel, table=True):
    __tablename__ = "fine_tuning_jobs"
    id: int | None = Field(default=None, primary_key=True)
    user_id: int
    dataset_id: int
    base_model: str
    learning_rate: float
    num_epochs: int
    status: str
    error_message: str | None = None
    completed_at: datetime | None = None


class DatasetRecord(SQLModel, table=True):
    __tablename__ = "datasets"
    id: int | None = Field(default=None, primary_key=True)
    s3_key: str


class TunedModel(SQLModel, table=True):
    __tablename__ = "tuned_models"
    id: int | None = Field(default=None, primary_key=True)
    user_id: int
    job_id: int = Field(unique=True)
    name: str
    base_model: str
    s3_key: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
