import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["SECRET_KEY"] = "test-secret"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

POLYGON = {
    "type": "Polygon",
    "coordinates": [[[-93.2, 16.7], [-93.19, 16.7], [-93.19, 16.71], [-93.2, 16.71], [-93.2, 16.7]]],
}


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


def auth_for(client, email):
    r = client.post("/api/auth/login", json={"email": email, "password": "demo123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.fixture(scope="session")
def tech(client):
    return auth_for(client, "tecnico@demo.mx")


@pytest.fixture(scope="session")
def producer(client):
    return auth_for(client, "productor@demo.mx")


@pytest.fixture(scope="session")
def viewer(client):
    return auth_for(client, "consulta@demo.mx")


@pytest.fixture(scope="session")
def analyst(client):
    return auth_for(client, "analista@demo.mx")
