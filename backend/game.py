"""遊戲 API：題庫／關卡、進度與星數、遊戲結果。"""
from flask import Blueprint, jsonify, request, session

from auth import error, login_required
from db import get_db, new_id, now
from game_data import LEVELS, MAX_LEVEL, compute_stars, public_game_data, sanitize_result

bp = Blueprint("game", __name__, url_prefix="/api/game")


def user_progress(user_id):
    """回傳 {level: {...}}，並附上已解鎖的最高關卡。"""
    rows = get_db().progress.find({"userId": user_id})
    levels = {}
    for r in rows:
        levels[r["level"]] = {
            "level": r["level"],
            "bestScore": r.get("bestScore", 0),
            "stars": r.get("stars", 0),
            "taskDone": r.get("taskDone", False),
            "cleared": r.get("cleared", False),
            "plays": r.get("plays", 0),
        }
    unlocked = 1
    while unlocked < MAX_LEVEL and levels.get(unlocked, {}).get("cleared"):
        unlocked += 1
    total = sum(v["stars"] for v in levels.values())
    return {"levels": levels, "unlocked": unlocked, "totalStars": total}


@bp.get("/data")
def game_data():
    return jsonify({"ok": True, **public_game_data()})


@bp.get("/progress")
@login_required
def progress():
    p = user_progress(session["user_id"])
    p["levels"] = list(p["levels"].values())
    return jsonify({"ok": True, **p})


@bp.post("/result")
@login_required
def submit_result():
    uid = session["user_id"]
    result = sanitize_result(request.get_json(silent=True) or {})
    level = LEVELS.get(result["level"])
    if not level:
        return error("關卡不存在")
    if result["level"] > user_progress(uid)["unlocked"]:
        return error("這一關還沒解鎖", 403)

    stars, done = compute_stars(level, result)
    db = get_db()

    session_doc = {
        "_id": new_id(),
        "userId": uid,
        **result,
        "stars": stars,
        "taskDone": done,
        "createdAt": now(),
    }
    db.game_sessions.insert_one(session_doc)

    # 每關只保留最佳紀錄：分數、星數取最大值，完成任務／過關一次就算
    old = db.progress.find_one({"userId": uid, "level": result["level"]}) or {}
    best_score = max(old.get("bestScore", 0), result["score"] if result["win"] else 0)
    best_stars = max(old.get("stars", 0), stars)
    is_new_record = result["win"] and result["score"] > old.get("bestScore", 0)
    db.progress.update_one(
        {"userId": uid, "level": result["level"]},
        {
            "$set": {
                "bestScore": best_score,
                "stars": best_stars,
                "taskDone": bool(old.get("taskDone")) or done,
                "cleared": bool(old.get("cleared")) or result["win"],
                "updatedAt": now(),
            },
            "$inc": {"plays": 1},
        },
        upsert=True,
    )

    p = user_progress(uid)
    return jsonify(
        {
            "ok": True,
            "sessionId": session_doc["_id"],
            "stars": stars,
            "taskDone": done,
            "newRecord": is_new_record,
            "unlocked": p["unlocked"],
            "totalStars": p["totalStars"],
        }
    )


@bp.get("/history")
@login_required
def history():
    rows = (
        get_db()
        .game_sessions.find({"userId": session["user_id"]})
        .sort("createdAt", -1)
        .limit(20)
    )
    out = []
    for r in rows:
        out.append(
            {
                "id": r["_id"],
                "level": r["level"],
                "score": r["score"],
                "win": r["win"],
                "stars": r["stars"],
                "mistakes": sum(s["mistakes"] for s in r["stats"].values()),
                "createdAt": r["createdAt"].isoformat(),
            }
        )
    return jsonify({"ok": True, "history": out})
