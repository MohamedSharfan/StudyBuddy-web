from typing import Annotated

from fastapi import Depends, Request

from studybuddy_api.config import Settings, get_settings
from studybuddy_api.repository import NoteRepository


def get_note_repository(request: Request) -> NoteRepository:
    return request.app.state.note_repository


SettingsDep = Annotated[Settings, Depends(get_settings)]
NoteRepoDep = Annotated[NoteRepository, Depends(get_note_repository)]
