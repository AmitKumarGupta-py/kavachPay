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
    GEMINI_MODEL: str = "gemini-helium"
    GEMINI_TRANSCRIBE_MODEL: str = "gemini-transcribe-1"
    GEMINI_TTS_MODEL: str = "gemini-3.8-flash-lite-tts"
    TTS_MAX_CHARS: int = 600
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024
    MAX_TEXT_CHARS: int = 12000
    MAX_AUDIO_DURATION_SECONDS: int = 300
    MAX_PDF_PAGES: int = 20
    MAX_IMAGE_PIXELS: int = 25_000_000
    MAX_IMAGE_DIMENSION: int = 10000
    REQUEST_TIMEOUT_SECONDS: int = 45
    GEMINI_MAX_CONCURRENCY: int = 8
    RATE_LIMIT_PER_MINUTE: int = 20
    UPLOAD_RATE_LIMIT_PER_MINUTE: int = 10
    TRUSTED_PROXY_HOPS: int = 1
    ENABLE_HSTS: bool = True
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
