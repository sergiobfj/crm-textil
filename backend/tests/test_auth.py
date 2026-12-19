from types import SimpleNamespace


def test_login_uses_the_anon_client(client, fake_supabase, fake_supabase_auth):
    fake_supabase_auth.auth.sign_in_with_password.return_value = SimpleNamespace(
        user=SimpleNamespace(id="user-1", email="pessoa@example.com"),
        session=SimpleNamespace(access_token="access", refresh_token="refresh"),
    )

    response = client.post(
        "/auth/login",
        json={"email": "pessoa@example.com", "password": "senha-falsa"},
    )

    assert response.status_code == 200
    assert response.json()["session"] == {
        "access_token": "access",
        "refresh_token": "refresh",
    }
    fake_supabase_auth.auth.sign_in_with_password.assert_called_once_with(
        {"email": "pessoa@example.com", "password": "senha-falsa"}
    )
    fake_supabase.auth.sign_in_with_password.assert_not_called()


def test_me_returns_the_profile_from_the_service_client(client, fake_supabase):
    fake_supabase.auth.get_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id="user-1", email="pessoa@example.com")
    )
    profile_query = fake_supabase.table.return_value.select.return_value
    profile_query.eq.return_value.single.return_value.execute.return_value = (
        SimpleNamespace(
            data={
                "organization_id": "org-1",
                "full_name": "Pessoa Teste",
                "role": "owner",
                "organizations": {"id": "org-1", "name": "Organização Teste"},
            }
        )
    )

    response = client.get("/auth/me", headers={"Authorization": "Bearer token-falso"})

    assert response.status_code == 200
    assert response.json()["organization_id"] == "org-1"
    fake_supabase.auth.get_user.assert_called_once_with("token-falso")
    fake_supabase.table.assert_called_once_with("profiles")
