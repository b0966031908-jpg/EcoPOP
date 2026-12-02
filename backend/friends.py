"""好友功能：搜尋帳號、送出／回覆好友邀請、好友排行。"""
import re

from flask import Blueprint, jsonify, request, session

from auth import error, login_required, public_user
from db import get_db, is_duplicate_error, new_id, now

bp = Blueprint("friends", __name__, url_prefix="/api/friends")


def star_summary(user_id):
    rows = get_db().progress.find({"userId": user_id})
    stars = {r["level"]: r.get("stars", 0) for r in rows}
    cleared = sum(1 for r in get_db().progress.find({"userId": user_id, "cleared": True}))
    return {"totalStars": sum(stars.values()), "cleared": cleared, "stars": stars}


def friend_ids(uid):
    rows = get_db().friendships.find({"status": "accepted", "$or": [{"from": uid}, {"to": uid}]})
    return {r["to"] if r["from"] == uid else r["from"] for r in rows}


def relation(uid, other):
    """回傳 none / friend / sent / received。"""
    db = get_db()
    a = db.friendships.find_one({"from": uid, "to": other})
    b = db.friendships.find_one({"from": other, "to": uid})
    if (a and a["status"] == "accepted") or (b and b["status"] == "accepted"):
        return "friend"
    if a:
        return "sent"
    if b:
        return "received"
    return "none"


@bp.get("")
@login_required
def list_friends():
    """好友排行（包含自己），依總星數排序。"""
    uid = session["user_id"]
    db = get_db()
    board = []
    for fid in friend_ids(uid) | {uid}:
        user = db.users.find_one({"_id": fid})
        if user:
            board.append({**public_user(user), **star_summary(fid), "isMe": fid == uid})
    board.sort(key=lambda u: (-u["totalStars"], -u["cleared"], u["username"]))
    for i, u in enumerate(board, 1):
        u["rank"] = i
    return jsonify({"ok": True, "friends": board})


@bp.get("/search")
@login_required
def search():
    uid = session["user_id"]
    q = (request.args.get("q") or "").strip().lower()
    if len(q) < 2:
        return error("請輸入至少 2 個字")
    pattern = "^" + re.escape(q)
    users = get_db().users.find({"username": {"$regex": pattern, "$options": "i"}}).limit(10)
    out = [
        {**public_user(u), "relation": relation(uid, u["_id"])}
        for u in users
        if u["_id"] != uid
    ]
    return jsonify({"ok": True, "users": out})


@bp.post("/request")
@login_required
def send_request():
    uid = session["user_id"]
    username = ((request.get_json(silent=True) or {}).get("username") or "").strip().lower()
    db = get_db()
    target = db.users.find_one({"username": username})
    if not target:
        return error("找不到這個帳號", 404)
    if target["_id"] == uid:
        return error("不能加自己為好友")

    rel = relation(uid, target["_id"])
    if rel == "friend":
        return error("你們已經是好友了")
    if rel == "sent":
        return error("已經送出邀請，等對方回覆")
    if rel == "received":
        # 對方先邀請過我：直接成為好友
        db.friendships.update_one(
            {"from": target["_id"], "to": uid},
            {"$set": {"status": "accepted", "acceptedAt": now()}},
        )
        return jsonify({"ok": True, "status": "friend"})

    try:
        db.friendships.insert_one(
            {"_id": new_id(), "from": uid, "to": target["_id"], "status": "pending", "createdAt": now()}
        )
    except Exception as exc:  # noqa: BLE001
        if is_duplicate_error(exc):
            return error("已經送出邀請")
        raise
    return jsonify({"ok": True, "status": "sent"})


@bp.get("/requests")
@login_required
def incoming():
    uid = session["user_id"]
    db = get_db()
    out = []
    for r in db.friendships.find({"to": uid, "status": "pending"}).sort("createdAt", -1):
        user = db.users.find_one({"_id": r["from"]})
        if user:
            out.append({"requestId": r["_id"], **public_user(user)})
    return jsonify({"ok": True, "requests": out})


@bp.post("/respond")
@login_required
def respond():
    uid = session["user_id"]
    data = request.get_json(silent=True) or {}
    db = get_db()
    req = db.friendships.find_one({"_id": data.get("requestId"), "to": uid, "status": "pending"})
    if not req:
        return error("找不到這筆邀請", 404)
    if data.get("accept"):
        db.friendships.update_one(
            {"_id": req["_id"]}, {"$set": {"status": "accepted", "acceptedAt": now()}}
        )
        return jsonify({"ok": True, "status": "friend"})
    db.friendships.delete_one({"_id": req["_id"]})
    return jsonify({"ok": True, "status": "declined"})


@bp.delete("/<username>")
@login_required
def remove(username):
    uid = session["user_id"]
    db = get_db()
    target = db.users.find_one({"username": username.lower()})
    if not target:
        return error("找不到這個帳號", 404)
    db.friendships.delete_one({"from": uid, "to": target["_id"]})
    db.friendships.delete_one({"from": target["_id"], "to": uid})
    return jsonify({"ok": True})
