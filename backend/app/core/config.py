from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[3]

class CorsSettings(BaseSettings):
    cors_origins: str = ""
    @property
    def cors_origins_list(self) -> list[str]:
        origins = []
        for value in self.cors_origins.split(","):
            origin = value.strip().rstrip("/")
            if origin:
                origins.append(origin)
        return origins

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


class Settings(BaseSettings):
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    password_reset_redirect_url: str = "http://127.0.0.1:5174/redefinir-senha"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()

