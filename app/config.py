from typing import Literal
from pathlib import Path
from pydantic import Field, computed_field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from cryptography.fernet import Fernet

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    JWT_SECRET: str = Field(min_length=16)
    PASSWORD_KEY: str
    ENVIRONMENT: Literal["dev", "prod"] = "dev"
    ALGORITHM: str = "HS256"
    TOKEN_HOURS: int = 2
    COOKIE_SECURE: bool | None = None

    @field_validator("PASSWORD_KEY")
    @classmethod
    def validate_fernet_key(cls, v: str) -> str:
        try:
            Fernet(v)
        except Exception:
            raise ValueError("PASSWORD_KEY inválida. Deve ser uma chave Fernet válida de 32 bytes em base64")
        return v

    @computed_field
    @property
    def COOKIE_EXPIRE_TIME(self) -> int:
        return self.TOKEN_HOURS * 3600 

    @computed_field
    @property
    def COOKIE_NAME(self) -> str:
        return "access_token" if self.ENVIRONMENT == "prod" else "access_token_dev"

    @property
    def is_cookie_secure(self):
        if self.COOKIE_SECURE is not None:
            return self.COOKIE_SECURE
        return self.ENVIRONMENT == "prod"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

