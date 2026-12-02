"""資料庫層：正式環境用 MongoDB Atlas（PyMongo），沒設定 MONGODB_URI 時改用記憶體資料庫。

集合（collection）設計：
    users          使用者帳號
    progress       每位玩家每一關的最佳紀錄（userId + level 唯一）
    game_sessions  每一場遊戲的詳細紀錄（各分類統計、分錯明細）
    friendships    好友邀請與好友關係

所有文件的 _id 都使用 uuid 字串，讓記憶體版與 MongoDB 版的程式碼完全相同。
"""
import copy
import re
import uuid
from datetime import datetime, timezone

_db = None


def new_id():
    return uuid.uuid4().hex


def now():
    return datetime.now(timezone.utc)


def init_db(app):
    """依設定建立資料庫連線並建立索引。"""
    global _db
    uri = app.config.get("MONGODB_URI")
    if uri:
        from pymongo import MongoClient, ASCENDING, DESCENDING

        client = MongoClient(uri, serverSelectionTimeoutMS=8000)
        _db = client[app.config["MONGODB_DB"]]
        _db.users.create_index([("username", ASCENDING)], unique=True)
        _db.progress.create_index([("userId", ASCENDING), ("level", ASCENDING)], unique=True)
        _db.game_sessions.create_index([("userId", ASCENDING), ("createdAt", DESCENDING)])
        _db.friendships.create_index([("from", ASCENDING), ("to", ASCENDING)], unique=True)
        _db.friendships.create_index([("to", ASCENDING), ("status", ASCENDING)])
        app.logger.info("已連線 MongoDB：%s", app.config["MONGODB_DB"])
    else:
        if app.config.get("SESSION_COOKIE_SECURE") and not app.config.get("TESTING"):
            # 正式環境（FLASK_ENV=production）多個 worker 不會共用記憶體，一定要設定 MongoDB
            raise RuntimeError("正式環境必須設定 MONGODB_URI")
        _db = MemoryDatabase()
        app.logger.warning("未設定 MONGODB_URI，使用記憶體資料庫（重啟後資料會消失）")
    return _db


def get_db():
    if _db is None:
        raise RuntimeError("資料庫尚未初始化")
    return _db


# ---------------------------------------------------------------------------
# 記憶體資料庫：只實作本專案用到的 PyMongo 語法，方便沒有網路或 Atlas 時本機測試
# ---------------------------------------------------------------------------
class DuplicateKeyError(Exception):
    pass


def _match(doc, flt):
    for key, cond in (flt or {}).items():
        if key == "$or":
            if not any(_match(doc, sub) for sub in cond):
                return False
            continue
        value = doc.get(key)
        if isinstance(cond, dict):
            for op, arg in cond.items():
                if op == "$in" and value not in arg:
                    return False
                if op == "$ne" and value == arg:
                    return False
                if op == "$regex":
                    flags = re.I if "i" in cond.get("$options", "") else 0
                    if not isinstance(value, str) or not re.search(arg, value, flags):
                        return False
        elif value != cond:
            return False
    return True


class _Result:
    def __init__(self, inserted_id=None, matched=0, upserted_id=None, deleted=0):
        self.inserted_id = inserted_id
        self.matched_count = matched
        self.upserted_id = upserted_id
        self.deleted_count = deleted


class _Cursor(list):
    def sort(self, key, direction=1):
        super().sort(key=lambda d: (d.get(key) is None, d.get(key)), reverse=direction == -1)
        return self

    def limit(self, n):
        return _Cursor(self[:n]) if n else self


class MemoryCollection:
    def __init__(self, unique=None):
        self.docs = []
        self.unique = unique or []

    def _check_unique(self, doc, skip=None):
        for fields in self.unique:
            for other in self.docs:
                if other is not skip and all(other.get(f) == doc.get(f) for f in fields):
                    raise DuplicateKeyError(f"duplicate key: {fields}")

    def create_index(self, *args, **kwargs):
        return None

    def insert_one(self, doc):
        doc = copy.deepcopy(doc)
        doc.setdefault("_id", new_id())
        self._check_unique(doc)
        self.docs.append(doc)
        return _Result(inserted_id=doc["_id"])

    def find_one(self, flt=None, projection=None):
        for d in self.docs:
            if _match(d, flt):
                return copy.deepcopy(d)
        return None

    def find(self, flt=None, projection=None):
        return _Cursor(copy.deepcopy(d) for d in self.docs if _match(d, flt))

    def count_documents(self, flt):
        return sum(1 for d in self.docs if _match(d, flt))

    def update_one(self, flt, update, upsert=False):
        for d in self.docs:
            if _match(d, flt):
                self._apply(d, update, inserting=False)
                return _Result(matched=1)
        if upsert:
            doc = {k: v for k, v in flt.items() if not k.startswith("$") and not isinstance(v, dict)}
            doc["_id"] = new_id()
            self._apply(doc, update, inserting=True)
            self._check_unique(doc)
            self.docs.append(doc)
            return _Result(upserted_id=doc["_id"])
        return _Result()

    def delete_one(self, flt):
        for i, d in enumerate(self.docs):
            if _match(d, flt):
                del self.docs[i]
                return _Result(deleted=1)
        return _Result()

    @staticmethod
    def _apply(doc, update, inserting):
        for k, v in update.get("$set", {}).items():
            doc[k] = copy.deepcopy(v)
        if inserting:
            for k, v in update.get("$setOnInsert", {}).items():
                doc[k] = copy.deepcopy(v)
        for k, v in update.get("$inc", {}).items():
            doc[k] = doc.get(k, 0) + v
        for k, v in update.get("$max", {}).items():
            doc[k] = v if doc.get(k) is None else max(doc[k], v)


class MemoryDatabase:
    def __init__(self):
        self.users = MemoryCollection(unique=[["username"]])
        self.progress = MemoryCollection(unique=[["userId", "level"]])
        self.game_sessions = MemoryCollection()
        self.friendships = MemoryCollection(unique=[["from", "to"]])


def is_duplicate_error(exc):
    if isinstance(exc, DuplicateKeyError):
        return True
    try:
        from pymongo.errors import DuplicateKeyError as MongoDup

        return isinstance(exc, MongoDup)
    except ImportError:
        return False
