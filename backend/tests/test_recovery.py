import httpx
import pytest

from app.api.recovery import INVALID_LINK, RECOVER_MESSAGE, RESET_MESSAGE

REDIRECT = "http://127.0.0.1:5174/redefinir-senha"
BEARER = {"Authorization": "Bearer token-de-recuperacao"}


def test_recover_sends_link_with_fixed_redirect(client, fake_supabase_auth):
    response = client.post("/auth/recover", json={"email": "pessoa@example.com"})

    assert response.status_code == 202
    assert response.json() == {"message": RECOVER_MESSAGE}
    fake_supabase_auth.auth.reset_password_for_email.assert_called_once_with(
        "pessoa@example.com", {"redirect_to": REDIRECT}
    )


def test_recover_gives_the_same_answer_when_supabase_fails(
    client, fake_supabase_auth, caplog
):
    fake_supabase_auth.auth.reset_password_for_email.side_effect = Exception(
        "User pessoa@example.com not found"
    )

    response = client.post("/auth/recover", json={"email": "pessoa@example.com"})

    assert response.status_code == 202
    assert response.json() == {"message": RECOVER_MESSAGE}
    assert "pessoa@example.com" not in caplog.text


def test_recover_rejects_invalid_email(client):
    response = client.post("/auth/recover", json={"email": "sem-arroba"})

    assert response.status_code == 422


@pytest.fixture
def supabase_rest(monkeypatch):
    """Substitui as chamadas REST do Supabase Auth e registra o que foi enviado."""
    calls = []
    state = {"put_status": 200}

    def put(url, *, json, headers, timeout):
        calls.append(("PUT", url, json, headers))
        return httpx.Response(state["put_status"], request=httpx.Request("PUT", url))

    def post(url, *, params, headers, timeout):
        calls.append(("POST", url, params, headers))
        return httpx.Response(204, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "put", put)
    monkeypatch.setattr(httpx, "post", post)
    return calls, state


def test_reset_password_updates_and_ends_sessions(client, supabase_rest):
    calls, _ = supabase_rest

    response = client.post(
        "/auth/reset-password", json={"password": "nova-senha-123"}, headers=BEARER
    )

    assert response.status_code == 200
    assert response.json() == {"message": RESET_MESSAGE}
    method, url, body, headers = calls[0]
    assert (method, url, body) == (
        "PUT",
        "https://database.example.invalid/auth/v1/user",
        {"password": "nova-senha-123"},
    )
    assert headers == {
        "apikey": "fake-anon-key",
        "Authorization": "Bearer token-de-recuperacao",
    }
    assert calls[1][:3] == (
        "POST",
        "https://database.example.invalid/auth/v1/logout",
        {"scope": "global"},
    )


@pytest.mark.parametrize("upstream_status", [401, 403])
def test_reset_password_with_expired_or_used_link(
    client, supabase_rest, upstream_status
):
    calls, state = supabase_rest
    state["put_status"] = upstream_status

    response = client.post(
        "/auth/reset-password", json={"password": "nova-senha-123"}, headers=BEARER
    )

    assert response.status_code == 400
    assert response.json() == {"detail": INVALID_LINK}
    assert len(calls) == 1


def test_reset_password_requires_token(client, supabase_rest):
    calls, _ = supabase_rest

    response = client.post("/auth/reset-password", json={"password": "nova-senha-123"})

    assert response.status_code in (401, 403)
    assert calls == []


def test_reset_password_rejects_short_password(client, supabase_rest):
    calls, _ = supabase_rest

    response = client.post(
        "/auth/reset-password", json={"password": "curta"}, headers=BEARER
    )

    assert response.status_code == 422
    assert calls == []


def test_reset_password_when_supabase_is_down(client, monkeypatch):
    def put(*args, **kwargs):
        raise httpx.ConnectError("https://private.example.invalid")

    monkeypatch.setattr(httpx, "put", put)

    response = client.post(
        "/auth/reset-password", json={"password": "nova-senha-123"}, headers=BEARER
    )

    assert response.status_code == 503
    assert "private.example.invalid" not in response.text


def test_recovery_routes_in_openapi(client):
    paths = client.get("/openapi.json").json()["paths"]

    assert paths["/auth/recover"]["post"]["tags"] == ["Auth"]
    assert paths["/auth/reset-password"]["post"]["tags"] == ["Auth"]
