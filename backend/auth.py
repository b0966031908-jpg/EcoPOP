"""帳號系統：註冊、登入、登出（Flask Session + 密碼雜湊）。"""
import re
from functools import wraps

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from db import get_db, is_duplicate_error, new_id, now

bp = Blueprint("auth", __name__, url_prefix="/api/auth")

USERNAME_RE = re.compile(r"^[A-Za-z0-9_]{3,20}$")


def error(message, status=400):
    return jsonify({"ok": False, "error": message}), status


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not session.get("user_id"):
            return error("請先登入", 401)
        return view(*args, **kwargs)

    return wrapper


def current_user():
    uid = session.get("user_id")
    return get_db().users.find_one({"_id": uid}) if uid else None


def public_user(user):
    return {
        "id": user["_id"],
        "username": user["username"],
        "displayName": user.get("displayName") or user["username"],
    }


@bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip().lower()
    password = data.get("password") or ""
    display_name = (data.get("displayName") or "").strip()[:20] or username

    if not USERNAME_RE.match(username):
        return error("帳號需為 3～20 個英文字母、數字或底線")
    if len(password) < 6:
        return error("密碼至少 6 個字元")

    user = {
        "_id": new_id(),
        "username": username,
        "displayName": display_name,
        "passwordHash": generate_password_hash(password),
        "createdAt": now(),
    }
    try:
        get_db().users.insert_one(user)
    except Exception as exc:  # noqa: BLE001
        if is_duplicate_error(exc):
            return error("這個帳號已經有人使用")
        raise

    session.clear()
    session.permanent = True
    session["user_id"] = user["_id"]
    return jsonify({"ok": True, "user": public_user(user)})


@bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip().lower()
    password = data.get("password") or ""
    user = get_db().users.find_one({"username": username})
    if not user or not check_password_hash(user["passwordHash"], password):
        return error("帳號或密碼錯誤", 401)

    session.clear()
    session.permanent = True
    session["user_id"] = user["_id"]
    return jsonify({"ok": True, "user": public_user(user)})


@bp.post("/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


@bp.get("/me")
def me():
    user = current_user()
    if not user:
        return jsonify({"ok": True, "user": None})
    return jsonify({"ok": True, "user": public_user(user)})
