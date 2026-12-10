from datetime import UTC, datetime
from threading import Lock
from uuid import UUID, uuid4

from studybuddy_api.schemas import Note, NoteCreate, NoteUpdate


class NoteRepository:
    """In-memory note store. Swap for a database-backed one with the same methods."""

    def __init__(self) -> None:
        self._notes: dict[UUID, Note] = {}
        self._lock = Lock()

    def list(self) -> list[Note]:
        return sorted(self._notes.values(), key=lambda n: n.created_at)

    def get(self, note_id: UUID) -> Note | None:
        return self._notes.get(note_id)

    def create(self, data: NoteCreate) -> Note:
        now = datetime.now(UTC)
        note = Note(id=uuid4(), created_at=now, updated_at=now, **data.model_dump())
        with self._lock:
            self._notes[note.id] = note
        return note

    def update(self, note_id: UUID, data: NoteUpdate) -> Note | None:
        with self._lock:
            note = self._notes.get(note_id)
            if note is None:
                return None
            changes = data.model_dump(exclude_unset=True, exclude_none=True)
            updated = note.model_copy(update={**changes, "updated_at": datetime.now(UTC)})
            self._notes[note_id] = updated
            return updated

    def delete(self, note_id: UUID) -> bool:
        with self._lock:
            return self._notes.pop(note_id, None) is not None
