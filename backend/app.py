"""EcoPop 後端進入點：Flask 同時提供 API 與前端靜態檔案。

本機執行：  python backend/app.py
正式佈署：  gunicorn --chdir backend app:app
"""
import os

from flask import Flask, jsonify, send_from_directory

import auth
import friends
import game
from config import Config
from db import init_db


def create_app(config_overrides=None):
    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)
    if config_overrides:
        app.config.update(config_overrides)

    init_db(app)
    app.register_blueprint(auth.bp)
    app.register_blueprint(game.bp)
    app.register_blueprint(friends.bp)

    frontend = str(app.config["FRONTEND_DIR"])

    @app.get("/api/health")
    def health():
        return jsonify({"ok": True, "db": "mongodb" if app.config["MONGODB_URI"] else "memory"})

    @app.get("/")
    def index():
        return send_from_directory(frontend, "index.html")

    @app.get("/<path:path>")
    def static_files(path):
        if path.startswith("api/"):
            return jsonify({"ok": False, "error": "API 不存在"}), 404
        return send_from_directory(frontend, path)

    @app.errorhandler(500)
    def server_error(_e):
        return jsonify({"ok": False, "error": "伺服器發生錯誤，請稍後再試"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_ENV") != "production")
