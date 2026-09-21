from functools import lru_cache

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "JobScope API"
    environment: str = "development"
    database_url: str = Field(
        validation_alias=AliasChoices("DATABASE_URL", "SUPABASE_DB_URL")
    )
    secret_key: str = Field(validation_alias="SECRET_KEY")
    crawler_user_agent: str = "JobScopeBot/1.0 (+https://jobsscope.dev/about)"
    crawler_connect_timeout_seconds: float = 5.0
    crawler_read_timeout_seconds: float = 15.0
    crawler_max_redirects: int = 5
    crawler_max_retries: int = 2
    crawler_max_response_bytes: int = 5_000_000

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def sqlalchemy_database_url(self) -> str:
        if self.database_url.startswith("postgresql+psycopg://"):
            return self.database_url
        if self.database_url.startswith("postgresql://"):
            return self.database_url.replace("postgresql://", "postgresql+psycopg://", 1)
        if self.database_url.startswith("postgres://"):
            return self.database_url.replace("postgres://", "postgresql+psycopg://", 1)
        return self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()
