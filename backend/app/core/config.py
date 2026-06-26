from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:changeme@shared-postgres-1:5432/furniture"
    REDIS_URL: str = "redis://shared-redis-1:6379/2"
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_DAYS: int = 30
    UPLOAD_DIR: str = "/app/uploads"
    ALLOWED_ORIGINS: str = "https://mebel.swiftstream.ru"
    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_CHAT_ID: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
