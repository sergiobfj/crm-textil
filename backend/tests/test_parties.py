from uuid import UUID

import httpx
import pytest
from fastapi.testclient import TestClient

A, B, U, V = [str(UUID(int=i)) for i in range(1, 5)]
DATA = {"name": "Fio", "is_customer": True}
HEAD = {"Authorization": "Bearer a"}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://database.example.invalid")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "fake-anon-key")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "fake-service-role-key")
    from app.main import app

    original = httpx.Client.request
    rows = []

    def send(self, method, url, **kwargs):
        if self.base_url.host == "testserver":
            return original(self, method, url, **kwargs)
        assert self.headers["apikey"] == "fake-anon-key"
        token = self.headers["authorization"].split()[1]
        user, org = (V, B) if token == "b" else (U, A)

        def result(data, status=200):
            return httpx.Response(status, json=data, request=httpx.Request(method, url))

        if url == "/auth/v1/user":
            return result({"id": user}, 401 if token == "bad" else 200)
        if url == "/rest/v1/profiles":
            assert kwargs["params"]["id"] == f"eq.{user}"
            return result(
                [
                    {
                        "id": user,
                        "organization_id": org,
                        "role": "staff" if token == "staff" else "owner",
                    }
                ]
            )
        assert url == "/rest/v1/parties"
        if method == "POST":
            data = kwargs["json"]
            assert data["organization_id"] == org
            if data["name"] == "error":
                return result({"message": "internal database detail"}, 500)
            now = "2026-12-01T00:00:00Z"
            rows.append(
                dict(
                    data,
                    id=str(UUID(int=len(rows) + 10)),
                    created_at=now,
                    updated_at=now,
                )
            )
            return result(rows[-1:], 201)
        assert kwargs["params"]["organization_id"] == f"eq.{org}"
        return result([row for row in rows if row["organization_id"] == org])

    monkeypatch.setattr(httpx.Client, "request", send)
    with TestClient(app) as test:
        yield test


def test_isolation(client):
    for token, org, role in [("a", A, "is_customer"), ("b", B, "is_supplier")]:
        response = client.post(
            "/parties",
            headers={"Authorization": f"Bearer {token}"},
            json={"name": "Fio", role: True, "credit_limit": "10.25"},
        )
        assert response.status_code == 201
        assert response.json()["organization_id"] == org
        assert response.json()[role]
    rows = client.get("/parties", headers=HEAD, params={"organization_id": B}).json()
    assert [row["organization_id"] for row in rows] == [A]


@pytest.mark.parametrize(
    "data",
    [
        {"is_customer": True},
        {"name": "Fio"},
        dict(DATA, name=" "),
        dict(DATA, credit_limit=-1),
        dict(DATA, organization_id=B),
    ],
)
def test_invalid(client, data):
    assert client.post("/parties", headers=HEAD, json=data).status_code == 422


def test_access(client):
    assert client.get("/parties").status_code == 401
    assert client.post("/parties", json=DATA).status_code == 401
    for token, status in [("bad", 401), ("staff", 403)]:
        assert (
            client.get(
                "/parties", headers={"Authorization": f"Bearer {token}"}
            ).status_code
            == status
        )
    response = client.post("/parties", headers=HEAD, json=dict(DATA, name="error"))
    assert response.status_code == 503 and "internal" not in response.text


def test_openapi(client):
    assert client.get("/docs").status_code == 200
    paths = client.get("/openapi.json").json()["paths"]["/parties"]
    for method, status in [("get", "200"), ("post", "201")]:
        assert paths[method]["security"] == [{"HTTPBearer": []}]
        assert status in paths[method]["responses"]
