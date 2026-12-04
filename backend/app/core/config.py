from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    PROJECT_NAME: str = "WORDLE API"
    DATABASE_URL: str = "postgresql://wordle_user:wordle_password@localhost:5432/wordle_db"
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days
    RESET_TIMEZONE: str = "Asia/Kolkata"
    CORS_ORIGINS: str = "http://localhost:5173","[https://wordle-but-better.vercel.app](https://wordle-but-better.vercel.app)"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    class Config:
        env_file = ".env"


settings = Settings()
