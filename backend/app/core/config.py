from pathlib import Path
from dotenv import load_dotenv
import os

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / '.env')

DEFAULT_DB_PATH = BACKEND_DIR / 'booknest.db'
DEFAULT_DATABASE_URL = f'sqlite:///{DEFAULT_DB_PATH.as_posix()}'
DATABASE_URL = os.getenv('DATABASE_URL', DEFAULT_DATABASE_URL)
SECRET_KEY = os.getenv('SECRET_KEY', 'unsafe-secret-change-me')
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv('ACCESS_TOKEN_EXPIRE_MINUTES', '15'))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv('REFRESH_TOKEN_EXPIRE_DAYS', '7'))
ALGORITHM = os.getenv('ALGORITHM', 'HS256')

FRONTEND_URLS = [origin.strip() for origin in os.getenv('FRONTEND_URLS', 'http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001').split(',') if origin.strip()]
FRONTEND_URL = FRONTEND_URLS[0] if FRONTEND_URLS else 'http://localhost:3000'
