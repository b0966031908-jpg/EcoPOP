"""題庫、關卡設定與星數計算（後端以這裡的規則為準，避免前端竄改星數）。"""
import json

from config import Config

with open(Config.DATA_DIR / "items.json", encoding="utf-8") as f:
    _items_data = json.load(f)
with open(Config.DATA_DIR / "levels.json", encoding="utf-8") as f:
    _levels_data = json.load(f)

CATEGORIES = {c["id"]: c for c in _items_data["categories"]}
ITEMS = {i["id"]: i for i in _items_data["items"]}
LEVELS = {lv["no"]: lv for lv in _levels_data["levels"]}
MAX_LEVEL = max(LEVELS)


def public_game_data():
    return {
        "categories": _items_data["categories"],
        "items": _items_data["items"],
        "levels": _levels_data["levels"],
        "source": _items_data.get("source", ""),
    }


def _int(value, default=0, lo=0, hi=10**7):
    try:
        return max(lo, min(hi, int(value)))
    except (TypeError, ValueError):
        return default


def sanitize_result(payload):
    """整理前端送來的遊戲結果，只保留需要的欄位並限制數值範圍。"""
    stats_in = payload.get("stats") or {}
    stats = {}
    for cat_id in CATEGORIES:
        s = stats_in.get(cat_id) or {}
        stats[cat_id] = {
            "shot": _int(s.get("shot")),
            "popped": _int(s.get("popped")),
            "dropped": _int(s.get("dropped")),
            "mistakes": _int(s.get("mistakes")),
        }

    confusions = []
    for c in (payload.get("confusions") or [])[:60]:
        item_id = c.get("item")
        near = c.get("near")
        if item_id in ITEMS and near in CATEGORIES:
            confusions.append({"item": item_id, "near": near})

    return {
        "level": _int(payload.get("level"), 0, 0, 999),
        "score": _int(payload.get("score")),
        "win": bool(payload.get("win")),
        "shots": _int(payload.get("shots")),
        "maxCombo": _int(payload.get("maxCombo")),
        "durationSec": _int(payload.get("durationSec")),
        "stats": stats,
        "confusions": confusions,
    }


def total_mistakes(result):
    return sum(s["mistakes"] for s in result["stats"].values())


def task_done(level, result):
    """依關卡任務判斷是否完成（必須過關才算）。"""
    if not result["win"]:
        return False
    task = level["task"]
    t, n = task["type"], task["count"]
    stats = result["stats"]
    if t == "clear_category":
        s = stats.get(task["category"], {})
        return s.get("popped", 0) + s.get("dropped", 0) >= n
    if t == "combo":
        return result["maxCombo"] >= n
    if t == "win_within":
        return result["shots"] <= n
    if t == "drop":
        return sum(s["dropped"] for s in stats.values()) >= n
    if t == "mistakes_max":
        return total_mistakes(result) <= n
    return False


def compute_stars(level, result):
    if not result["win"]:
        return 0, False
    s1, s2 = level["starScores"]
    done = task_done(level, result)
    stars = int(result["score"] >= s1) + int(result["score"] >= s2) + int(done)
    return stars, done
