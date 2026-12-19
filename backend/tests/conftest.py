from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app
from app.services.supabase import get_supabase, get_supabase_auth

FAKE_SETTINGS = Settings(
    supabase_url="https://database.example.invalid",
    supabase_anon_key="fake-anon-key",
    supabase_service_role_key="fake-service-role-key",
)


@pytest.fixture(autouse=True)
def clear_caches():
    """Evita que um teste herde settings ou clientes cacheados de outro."""
    yield
    get_settings.cache_clear()
    get_supabase.cache_clear()
    get_supabase_auth.cache_clear()


@pytest.fixture
def fake_supabase():
    """Cliente falso no lugar do cliente com service role."""
    return MagicMock(name="supabase")


@pytest.fixture
def fake_supabase_auth():
    """Cliente falso no lugar do cliente com anon key."""
    return MagicMock(name="supabase_auth")


@pytest.fixture
def client(fake_supabase, fake_supabase_auth):
    app.dependency_overrides[get_settings] = lambda: FAKE_SETTINGS
    app.dependency_overrides[get_supabase] = lambda: fake_supabase
    app.dependency_overrides[get_supabase_auth] = lambda: fake_supabase_auth

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
