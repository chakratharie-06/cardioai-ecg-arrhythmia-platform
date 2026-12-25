"""
CardioAI API Endpoint Unit & Integration Tests
"""

import pytest
from fastapi.testclient import TestClient
from main import app


@pytest.fixture(scope="module")
def client():
    """Context manager client to trigger FastAPI lifespan startup/seeding."""
    with TestClient(app) as c:
        yield c


def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "CardioAI API"
    assert data["status"] == "running"


def test_health_check_endpoint(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "model_loaded" in data


def test_auth_demo_login(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@cardioai.dev", "password": "demo1234"},
    )
    assert response.status_code == 200
    tokens = response.json()
    assert "access_token" in tokens
    assert tokens["token_type"] == "bearer"


def test_auth_invalid_login(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "nonexistent@cardioai.dev", "password": "wrongpassword"},
    )
    assert response.status_code == 401


def test_patients_list_authorized(client):
    # Login first
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@cardioai.dev", "password": "demo1234"},
    )
    token = login_resp.json()["access_token"]

    response = client.get(
        "/api/v1/patients",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    patients = response.json()
    assert isinstance(patients, list)
    assert len(patients) >= 1


def test_open_registration_and_login(client):
    import uuid
    unique_email = f"TestUser_{uuid.uuid4().hex[:8]}@Example.com"
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": unique_email,
            "password": "mysecurepassword",
            "full_name": "Alex Rivera",
            "role": "researcher",
        },
    )
    assert reg_resp.status_code == 200
    reg_tokens = reg_resp.json()
    assert "access_token" in reg_tokens

    # Login should work case-insensitively
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": unique_email.lower(), "password": "mysecurepassword"},
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]

    me_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["full_name"] == "Alex Rivera"
    assert me_resp.json()["role"] == "researcher"


def test_guest_login(client):
    resp = client.post("/api/v1/auth/guest")
    assert resp.status_code == 200
    data = resp.json()
    assert data["token_type"] == "bearer"
    token = data["access_token"]

    me_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "guest"

    summary_resp = client.get("/api/v1/analytics/summary", headers={"Authorization": f"Bearer {token}"})
    assert summary_resp.status_code == 200
    summary = summary_resp.json()
    assert "avg_confidence" in summary
    assert isinstance(summary["avg_confidence"], float)
