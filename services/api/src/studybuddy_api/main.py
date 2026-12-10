from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from studybuddy_api import __version__
from studybuddy_api.config import Settings, get_settings
from studybuddy_api.repository import NoteRepository
from studybuddy_api.routers import health, notes


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()

    app = FastAPI(title=settings.app_name, version=__version__)
    app.state.note_repository = NoteRepository()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health.router)
    app.include_router(notes.router)
    return app


app = create_app()
