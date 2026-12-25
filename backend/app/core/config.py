from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://prepmate:local-dev-only@localhost:5432/prepmate"
    jwt_secret_key: str = "development-only-change-this-secret-before-deploying"
    access_token_minutes: int = 20
    refresh_token_days: int = 7
    cors_origins: list[str] = ["http://localhost:5173"]
    log_level: str = "INFO"
    ml_service_url: str | None = None

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> str | list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
