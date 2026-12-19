"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


_REPO_ENV = Path(__file__).resolve().parents[2] / ".env"
_BACKEND_ENV = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    """Runtime settings for KavachPay AI backend."""

    model_config = SettingsConfigDict(
        env_file=(_REPO_ENV, _BACKEND_ENV),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-4-hydrogen"
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024
    MAX_TEXT_CHARS: int = 12000
    REQUEST_TIMEOUT_SECONDS: int = 45
    RATE_LIMIT_PER_MINUTE: int = 20
    ALLOWED_ORIGINS: str = ""
    FRONTEND_DIST_DIR: str = "/app/frontend_dist"

    def resolve_frontend_dist_dir(self) -> Path | None:
        """Return existing frontend dist directory path, checking local dev fallback."""
        configured = Path(self.FRONTEND_DIST_DIR)
        if configured.is_dir() and (configured / "index.html").is_file():
            return configured
        local_fallback = Path(__file__).resolve().parents[2] / "frontend" / "dist"
        if local_fallback.is_dir() and (local_fallback / "index.html").is_file():
            return local_fallback
        return None

    def parsed_allowed_origins(self) -> list[str]:
        """Split comma-separated CORS origins into a clean list."""
        if not self.ALLOWED_ORIGINS:
            return []
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
