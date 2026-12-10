from uuid import uuid4

import pytest
from fastapi.testclient import TestClient


def create_note(client: TestClient, title: str = "Photosynthesis", body: str = "Light → sugar"):
    response = client.post("/v1/notes", json={"title": title, "body": body})
    assert response.status_code == 201
    return response.json()


def test_list_starts_empty(client: TestClient) -> None:
    response = client.get("/v1/notes")

    assert response.status_code == 200
    assert response.json() == []


def test_create_and_get_note(client: TestClient) -> None:
    created = create_note(client)

    assert created["title"] == "Photosynthesis"
    assert created["body"] == "Light → sugar"
    assert created["created_at"] == created["updated_at"]

    fetched = client.get(f"/v1/notes/{created['id']}")
    assert fetched.status_code == 200
    assert fetched.json() == created


def test_list_returns_notes_in_creation_order(client: TestClient) -> None:
    first = create_note(client, title="First")
    second = create_note(client, title="Second")

    ids = [note["id"] for note in client.get("/v1/notes").json()]

    assert ids == [first["id"], second["id"]]


def test_body_defaults_to_empty(client: TestClient) -> None:
    response = client.post("/v1/notes", json={"title": "No body"})

    assert response.status_code == 201
    assert response.json()["body"] == ""


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"title": ""},
        {"title": "x" * 201},
        {"title": "ok", "body": "x" * 10_001},
    ],
)
def test_create_rejects_invalid_payload(client: TestClient, payload: dict) -> None:
    assert client.post("/v1/notes", json=payload).status_code == 422


def test_update_changes_only_sent_fields(client: TestClient) -> None:
    created = create_note(client)

    response = client.patch(f"/v1/notes/{created['id']}", json={"title": "Respiration"})

    assert response.status_code == 200
    updated = response.json()
    assert updated["title"] == "Respiration"
    assert updated["body"] == created["body"]
    assert updated["created_at"] == created["created_at"]
    assert updated["updated_at"] >= created["updated_at"]


def test_update_rejects_empty_title(client: TestClient) -> None:
    created = create_note(client)

    response = client.patch(f"/v1/notes/{created['id']}", json={"title": ""})

    assert response.status_code == 422


def test_delete_removes_note(client: TestClient) -> None:
    created = create_note(client)

    assert client.delete(f"/v1/notes/{created['id']}").status_code == 204
    assert client.get(f"/v1/notes/{created['id']}").status_code == 404
    assert client.get("/v1/notes").json() == []


@pytest.mark.parametrize(
    ("method", "json"),
    [("get", None), ("patch", {"title": "x"}), ("delete", None)],
)
def test_missing_note_returns_404(client: TestClient, method: str, json: dict | None) -> None:
    missing_id = uuid4()

    response = client.request(method.upper(), f"/v1/notes/{missing_id}", json=json)

    assert response.status_code == 404
    assert response.json() == {"detail": f"Note {missing_id} not found"}


def test_invalid_id_returns_422(client: TestClient) -> None:
    assert client.get("/v1/notes/not-a-uuid").status_code == 422


def test_each_app_has_its_own_store(client: TestClient, settings) -> None:
    from studybuddy_api.main import create_app

    create_note(client)
    with TestClient(create_app(settings)) as other:
        assert other.get("/v1/notes").json() == []
