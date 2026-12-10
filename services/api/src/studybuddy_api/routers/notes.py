from uuid import UUID

from fastapi import APIRouter, HTTPException, Response, status

from studybuddy_api.dependencies import NoteRepoDep
from studybuddy_api.schemas import Note, NoteCreate, NoteUpdate

router = APIRouter(prefix="/v1/notes", tags=["notes"])


def _not_found(note_id: UUID) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Note {note_id} not found")


@router.get("", response_model=list[Note])
def list_notes(repo: NoteRepoDep) -> list[Note]:
    return repo.list()


@router.post("", response_model=Note, status_code=status.HTTP_201_CREATED)
def create_note(data: NoteCreate, repo: NoteRepoDep) -> Note:
    return repo.create(data)


@router.get("/{note_id}", response_model=Note)
def get_note(note_id: UUID, repo: NoteRepoDep) -> Note:
    note = repo.get(note_id)
    if note is None:
        raise _not_found(note_id)
    return note


@router.patch("/{note_id}", response_model=Note)
def update_note(note_id: UUID, data: NoteUpdate, repo: NoteRepoDep) -> Note:
    note = repo.update(note_id, data)
    if note is None:
        raise _not_found(note_id)
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: UUID, repo: NoteRepoDep) -> Response:
    if not repo.delete(note_id):
        raise _not_found(note_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
