from app.core.config import CorsSettings
from app.services.supabase import get_supabase, get_supabase_auth


def test_clients_use_the_right_key_and_are_cached(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://database.example.invalid")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "fake-anon-key")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "fake-service-role-key")

    assert get_supabase().supabase_key == "fake-service-role-key"
    assert get_supabase_auth().supabase_key == "fake-anon-key"
    assert get_supabase() is get_supabase()
    assert get_supabase_auth() is get_supabase_auth()


def test_cors_origins_list_is_trimmed(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", " http://localhost:5173/ ,, https://app.example ")

    assert CorsSettings().cors_origins_list == [
        "http://localhost:5173",
        "https://app.example",
    ]
