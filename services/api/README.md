# StudyBuddy API (FastAPI)

A small FastAPI service that lives next to the Next.js website. It is not deployed with the website (`services/` is in `.vercelignore`).

## What's in it

| Route | What it does |
|---|---|
| `GET /health` | Status, version and environment |
| `GET /v1/notes` | List notes, oldest first |
| `POST /v1/notes` | Create a note (`title` 1–200 chars, optional `body` up to 10,000) |
| `GET /v1/notes/{id}` | Get one note |
| `PATCH /v1/notes/{id}` | Change only the fields you send |
| `DELETE /v1/notes/{id}` | Delete a note |

Interactive docs are at `/docs` once the server runs.

Notes are kept in memory (`src/studybuddy_api/repository.py`), so they are lost on restart. To store them in a database, write a repository with the same methods and set it on `app.state.note_repository` in `create_app`.

## Layout

```
services/api/
├── pyproject.toml
├── src/studybuddy_api/
│   ├── main.py          # create_app() factory and the `app` uvicorn runs
│   ├── config.py        # settings from environment variables / .env
│   ├── dependencies.py  # FastAPI dependencies (settings, repository)
│   ├── repository.py    # in-memory note store
│   ├── schemas.py       # Pydantic request/response models
│   └── routers/         # health.py, notes.py
└── tests/               # pytest + FastAPI TestClient
```

## Run it

Needs Python 3.11+ and [uv](https://docs.astral.sh/uv/). From `services/api/`:

```bash
uv sync
```

```bash
uv run uvicorn studybuddy_api.main:app --reload
```

Settings come from environment variables or a `.env` file (see `.env.example`): `APP_NAME`, `ENVIRONMENT`, `CORS_ORIGINS` (a JSON list, `["http://localhost:3000"]` by default).

## Test and lint

```bash
uv run pytest --cov=studybuddy_api
```

```bash
uv run ruff check . && uv run ruff format --check .
```

Each test gets a fresh app from `create_app()`, so tests never share notes.
