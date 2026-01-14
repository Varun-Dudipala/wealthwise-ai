from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    app_name: str = "WealthWise AI"
    database_url: str = "sqlite:///./wealthwise.db"
    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    jwt_secret: str = "changeme"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    class Config:
        env_file = (str(ROOT_DIR / ".env"), str(BASE_DIR / ".env"))
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    return Settings()
