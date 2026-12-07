import os

PUBLIC_API_URL = os.getenv("PUBLIC_API_URL", "http://localhost:8000/api").rstrip("/")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-me")
TOKEN_TTL_HOURS = int(os.getenv("TOKEN_TTL_HOURS", "8"))
SEED_DEMO_USERS = os.getenv("SEED_DEMO_USERS", "true").lower() == "true"
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "demo123")
