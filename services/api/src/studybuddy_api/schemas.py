from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class NoteBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(default="", max_length=10_000)


class NoteCreate(NoteBase):
    pass


class NoteUpdate(BaseModel):
    """Partial update: only the fields that are sent are changed."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    body: str | None = Field(default=None, max_length=10_000)


class Note(NoteBase):
    id: UUID
    created_at: datetime
    updated_at: datetime


class HealthStatus(BaseModel):
    status: str
    version: str
    environment: str
