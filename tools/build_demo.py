"""把前端打包成「單一 HTML 試玩版」：不需要 Flask、MongoDB，直接用瀏覽器打開就能玩。

用法：python tools/build_demo.py
輸出：demo/ecopop-demo.html

試玩版用 tools/demo/mock-api.js 在瀏覽器裡模擬後端 API，進度存在 localStorage；
好友功能需要伺服器，試玩版無法使用。
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONT = ROOT / "frontend"
OUT = ROOT / "demo" / "ecopop-demo.html"

DEMO_BAR = """
<div class="demo-bar">
  <span>🎮 試玩版：進度只存在這個瀏覽器，好友功能需用完整版</span>
  <span class="demo-actions">
    <button class="btn btn-small" id="demo-unlock">解鎖全部關卡</button>
    <button class="btn btn-small btn-ghost" id="demo-reset">重置進度</button>
  </span>
</div>
"""

DEMO_CSS = """
.demo-bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
  max-width: 960px; margin: 0 auto; padding: 8px 16px 0; font-size: 13px; color: var(--muted); }
.demo-actions { display: flex; gap: 6px; }
#view-auth { min-height: calc(100vh - 80px); }
"""

DEMO_JS = """
document.getElementById("demo-unlock").addEventListener("click", async () => {
  try {
    EcoPopDemo.unlockAll();
    await loadProgress();
    renderLevels();
    if (!state.game) show("levels");
  } catch (e) { /* 尚未登入時略過 */ }
});
document.getElementById("demo-reset").addEventListener("click", () => {
  EcoPopDemo.reset();
  location.reload();
});
"""


def script(code):
    return "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>"


def main():
    html = (FRONT / "index.html").read_text(encoding="utf-8")
    items = json.loads((ROOT / "backend/data/items.json").read_text(encoding="utf-8"))
    levels = json.loads((ROOT / "backend/data/levels.json").read_text(encoding="utf-8"))
    data = {**items, **levels}

    css = (FRONT / "css/style.css").read_text(encoding="utf-8") + DEMO_CSS
    html = html.replace('<link rel="stylesheet" href="css/style.css">', f"<style>\n{css}\n</style>")
    html = html.replace("<title>分類泡泡龍 EcoPop</title>", "<title>EcoPop 試玩版</title>")
    html = html.replace('<div id="app">', DEMO_BAR + '<div id="app">', 1)

    # 依原本順序內嵌 JS，並在 api.js 後面插入模擬 API
    def inline(match):
        name = match.group(1)
        code = (FRONT / "js" / name).read_text(encoding="utf-8")
        parts = [script(code)]
        if name == "api.js":
            parts = [
                script("window.ECOPOP_DATA = " + json.dumps(data, ensure_ascii=False) + ";"),
                script(code.replace("const API = {", "window.API = {", 1)),
                script((ROOT / "tools/demo/mock-api.js").read_text(encoding="utf-8")),
            ]
        if name == "app.js":
            parts.append(script(DEMO_JS))
        return "\n".join(parts)

    html = re.sub(r'<script src="js/([\w-]+\.js)"></script>', inline, html)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print(f"已輸出 {OUT.relative_to(ROOT)}（{OUT.stat().st_size // 1024} KB）")


if __name__ == "__main__":
    main()
