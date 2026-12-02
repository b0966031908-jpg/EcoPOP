"""EcoPop 設定：全部從環境變數讀取，可放在專案根目錄的 .env 檔。"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent


def _load_dotenv():
    """簡易 .env 讀取（不依賴 python-dotenv）。已存在的環境變數不會被覆蓋。"""
    env_file = ROOT_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv()


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = os.environ.get("FLASK_ENV") == "production"
    PERMANENT_SESSION_LIFETIME = 60 * 60 * 24 * 14  # 14 天

    # MongoDB Atlas 連線字串；留空時改用記憶體資料庫（僅供本機測試，重開就清空）
    MONGODB_URI = os.environ.get("MONGODB_URI", "")
    MONGODB_DB = os.environ.get("MONGODB_DB", "ecopop")

    FRONTEND_DIR = ROOT_DIR / "frontend"
    DATA_DIR = BASE_DIR / "data"
