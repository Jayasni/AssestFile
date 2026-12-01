from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError


class Settings(BaseSettings):
    database_url: str
    cors_origins: str = "http://localhost:5173"
    jwt_secret: str
    upload_dir: str = "backend/uploads"
    max_upload_bytes: int = 10485760
    redis_url: str | None = None

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    @field_validator("database_url")
    @classmethod
    def require_postgresql_psycopg(cls, value: str) -> str:
        try:
            url = make_url(value)
        except (ArgumentError, TypeError):
            raise ValueError("DATABASE_URL must be a valid PostgreSQL URL") from None

        if url.drivername == "postgresql":
            url = url.set(drivername="postgresql+psycopg")
        elif url.drivername != "postgresql+psycopg":
            raise ValueError(
                "DATABASE_URL must use PostgreSQL with the psycopg driver"
            )

        return url.render_as_string(hide_password=False)


settings = Settings()
