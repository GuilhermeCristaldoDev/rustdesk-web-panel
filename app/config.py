from typing import Literal
from pathlib import Path
from pydantic import computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    JWT_SECRET: str
    PASSWORD_KEY: str
    ENVIRONMENT: Literal["dev", "prod"] = "dev"
    ALGORITHM: str = "HS256"
    TOKEN_HOURS: int = 2

    @computed_field
    @property
    def COOKIE_EXPIRE_TIME(self) -> int:
        return self.TOKEN_HOURS * 3600 

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

