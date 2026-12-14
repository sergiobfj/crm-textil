import httpx
import pytest
from fastapi.testclient import TestClient

CONNECTED = {"status": "ok", "database": "connected"}
DISCONNECTED = {"status": "error", "database": "disconnected"}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://database.example.invalid")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "fake-anon-key")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "fake-service-role-key")
    from app.main import app

    with TestClient(app) as test_client:
        yield test_client


def test_database_connected_without_retrieving_rows(client, monkeypatch):
    def head(url, *, params, headers, timeout):
        assert url == "https://database.example.invalid/rest/v1/parties"
        assert params == {"select": "id", "limit": "0"}
        assert headers == {
            "apikey": "fake-anon-key",
            "Authorization": "Bearer fake-anon-key",
        }
        assert timeout == 5.0
        return httpx.Response(
            200, json=[{"id": "fake-customer-id"}], request=httpx.Request("HEAD", url)
        )

    monkeypatch.setattr(httpx, "head", head)
    response = client.get("/health/database")

    assert response.status_code == 200
    assert response.json() == CONNECTED


@pytest.mark.parametrize("failure", [httpx.ConnectError, httpx.ReadTimeout])
def test_database_transport_failure(client, monkeypatch, caplog, capsys, failure):
    secrets = ["https://private.example.invalid", "fake-password", "fake-token"]

    def head(*args, **kwargs):
        raise failure(" ".join(secrets))

    monkeypatch.setattr(httpx, "head", head)
    response = client.get("/health/database")

    assert response.status_code == 503
    assert response.json() == DISCONNECTED
    streams = capsys.readouterr()
    for secret in secrets:
        assert secret not in response.text
        assert secret not in caplog.text
        assert secret not in streams.out + streams.err


@pytest.mark.parametrize("upstream_status", [401, 403, 503])
def test_database_upstream_failure(client, monkeypatch, upstream_status):
    def head(url, **kwargs):
        return httpx.Response(upstream_status, request=httpx.Request("HEAD", url))

    monkeypatch.setattr(httpx, "head", head)
    response = client.get("/health/database")

    assert response.status_code == 503
    assert response.json() == DISCONNECTED


def test_database_openapi_and_docs(client):
    assert client.get("/docs").status_code == 200
    operation = client.get("/openapi.json").json()["paths"]["/health/database"]["get"]
    assert operation["tags"] == ["Health"]
    for status_code, example in [("200", CONNECTED), ("503", DISCONNECTED)]:
        media_type = operation["responses"][status_code]["content"]["application/json"]
        assert media_type["example"] == example
        assert "$ref" in media_type["schema"]
