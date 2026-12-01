import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
if os.getenv("APP_ENV") != "test":
    load_dotenv(BASE_DIR / ".env", override=True)


class Settings:
    app_env: str = os.getenv("APP_ENV", "development")
    port: int = int(os.getenv("PORT", "8000"))
    frontend_url: str = os.getenv("FRONTEND_URL", "http://localhost:5173")

    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'supportx_fastapi.db').as_posix()}")

    jwt_secret: str = os.getenv("JWT_SECRET", "supportx-dev-secret-change-in-production")
    jwt_algorithm: str = os.getenv("JWT_ALGORITHM", "HS256")
    jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))

    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

    bright_data_api_key: str = os.getenv("BRIGHT_DATA_API_KEY", "")
    bright_data_zone: str = os.getenv("BRIGHT_DATA_ZONE", "serp_api1")
    bright_data_dataset_amazon: str = os.getenv("BRIGHT_DATA_DATASET_AMAZON", "gd_l7q7dkf244hwjntr0")
    bright_data_dataset_walmart: str = os.getenv("BRIGHT_DATA_DATASET_WALMART", "gd_l95fol7l1ru6rlo116")
    bright_data_dataset_ebay: str = os.getenv("BRIGHT_DATA_DATASET_EBAY", "gd_ltr9mjt81n0zzdx1l")
    bright_data_poll_timeout_sec: int = int(os.getenv("BRIGHT_DATA_POLL_TIMEOUT_SEC", "20"))
    bright_data_cache_ttl_minutes: int = int(os.getenv("BRIGHT_DATA_CACHE_TTL_MINUTES", "60"))


settings = Settings()
