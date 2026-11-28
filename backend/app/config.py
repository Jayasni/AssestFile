from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = (
        "postgresql+psycopg://assistflow:change-me@localhost:5432/assistflow"
    )
    cors_origins: str = "http://localhost:5173"
    jwt_secret: str = "replace-with-a-long-random-development-secret"
    upload_dir: str = "backend/uploads"
    max_upload_bytes: int = 10485760

    model_config = SettingsConfigDict(
        env_file="backend/.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
