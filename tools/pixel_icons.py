"""EcoPop 像素圖示原稿：39 種垃圾，每張 16×16。

用法：python tools/pixel_icons.py
輸出：frontend/js/pixel-icons.js（遊戲讀取）、docs/icons-preview.png（預覽總表）

畫法：每個字元代表一格顏色（見 PALETTE），「.」是透明。
只需要畫填色，程式會自動在外圍補上深色描邊（k）；圖內要分隔的地方可以自己寫 k。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
N = 16

PALETTE = {
    "k": "#1a1c2c",  # 描邊
    "z": "#3b2a32",  # 很深的咖啡（珍珠、種子）
    "w": "#ffffff",
    "l": "#d4d9e3",  # 淺灰
    "g": "#94a0b4",  # 灰
    "d": "#566c86",  # 深灰
    "s": "#e3e9f2",  # 金屬亮面
    "S": "#9aa8bf",  # 金屬暗面
    "r": "#e43b44",
    "R": "#9e2835",
    "p": "#f6a5b8",  # 粉
    "P": "#c8607e",  # 深粉
    "o": "#f77622",
    "y": "#fee761",
    "Y": "#e8a93b",  # 金黃
    "e": "#f6ead0",  # 米白（蛋殼、麵包、骨頭）
    "t": "#e4a672",  # 淺咖啡
    "n": "#b86f50",  # 咖啡
    "N": "#733e39",  # 深咖啡
    "L": "#a6e05a",  # 淺綠
    "G": "#4fb848",  # 綠
    "D": "#24704a",  # 深綠
    "c": "#9ce6f5",  # 淺藍（玻璃、螢幕）
    "C": "#41a6f6",  # 藍
    "b": "#2a7bd8",  # 深一點的藍
    "B": "#1b4e8a",  # 深藍
}

ICONS = {}


def art(name, rows):
    ICONS[name] = [r.ljust(N, ".")[:N] for r in rows] + ["." * N] * (N - len(rows))


def blank():
    return [["."] * N for _ in range(N)]


def put(g, r, c, ch):
    if 0 <= r < N and 0 <= c < N:
        g[r][c] = ch


# ---------------- 紙類 ----------------
art("newspaper", [
    "",
    "..wwwwwwwwwwww",
    "..wddddddddddw",
    "..wwwwwwwwwwww",
    "..wdddwwggggww",
    "..wdddwwwwwwww",
    "..wdddwwggggww",
    "..wwwwwwwwwwww",
    "..wggggwwggggw",
    "..wwwwwwwwwwww",
    "..wggggwwggggw",
    "..wwwwwwwwwwww",
    "..wggggwwgggww",
    "..llllllllllll",
])
art("carton", [
    "",
    "",
    ".tttttyytttttt",
    ".tttttyytttttt",
    ".kkkkkkkkkkkkk",
    ".nnnnnyynnnnnn",
    ".nnnnnyynnnnnn",
    ".nnnnnnnnnnnnn",
    ".nnnnnnnnnnnnn",
    ".nnwwwwnnnnnnn",
    ".nnwddwnnnnnnn",
    ".nnwwwwnnnnnnn",
    ".NNNNNNNNNNNNN",
])
art("books", [
    "",
    "",
    "...BBBBBBBBBBw",
    "...BbyybbbbbBw",
    "...BBBBBBBBBBw",
    "..kkkkkkkkkkkk",
    "..RrrrrrrrrrRw",
    "..RrwwrrrrrrRw",
    "..RRRRRRRRRRRw",
    ".kkkkkkkkkkkk",
    ".DGGGGGGGGGGDw",
    ".DGyyyGGGGGGDw",
    ".DDDDDDDDDDDDw",
])
art("papercup", [
    "",
    "..llllllllllll",
    "..gggggggggggg",
    "...wwwwwwwwww",
    "...wwwwwwwwww",
    "...nnnnnnnnnn",
    "...nnnwwnnnnn",
    "....nnnnnnnn",
    "....wwwwwwww",
    "....wwwwwwww",
    ".....wwwwww",
    ".....wwwwww",
    ".....llllll",
])
art("tetrapak", [
    "",
    "..........ll",
    ".........ll",
    "........ll",
    "...GGGGGlGGG",
    "...GGGGGGGGG",
    "...GwwwwwwwG",
    "...GwooYowwG",
    "...GwoooowwG",
    "...GwooooLwG",
    "...GwwwwLLwG",
    "...GGGGGGGGG",
    "...DDDDDDDDD",
])
art("envelope", [
    "",
    "",
    "",
    ".wwwwwwwwwwwwww",
    ".lwwwwwwwwwwwwl",
    ".wlwwwwwwwwwwlw",
    ".wwlwwwwwwwwlww",
    ".wwwlwwwwwwlwww",
    ".wwwwllllllwwww",
    ".wwwwwwwwwwwwww",
    ".wwwwwwwwwwwwww",
    ".llllllllllllll",
])

# ---------------- 塑膠類 ----------------
art("shampoo", [
    "",
    "...gggggg",
    "...gggggg",
    ".......gg",
    ".......gg",
    "......SSSS",
    "....ccccccccc",
    "....cwcccccCc",
    "....cwcccccCc",
    "....wwwwwwwww",
    "....wbbbbbbbw",
    "....wwwwwwwww",
    "....cwcccccCc",
    "....CCCCCCCCC",
])
art("bucket", [
    "",
    "....gggggggg",
    "...g........g",
    "..g..........g",
    ".CCCCCCCCCCCCCC",
    ".kkkkkkkkkkkkkk",
    "..bcbbbbbbbbbB",
    "..bcbbbbbbbbbB",
    "..bcbbbbbbbbbB",
    "...bcbbbbbbbB",
    "...bbbbbbbbbB",
    "...bbbbbbbbbB",
    "....BBBBBBBB",
])
art("bubbletea", [
    ".........r",
    "........r",
    ".......rr",
    "..llllllrlllll",
    "..cccccrrccccc",
    "...ttttrrtttt",
    "...ttttrrtttt",
    "...ttttttttt",
    "....tzttzttt",
    "....zttztzt",
    "....tzzttzz",
    ".....zzzzz",
    ".....llll",
])
art("babybottle", [
    "",
    ".......pp",
    "......pppp",
    "......pppp",
    ".....pppppp",
    "....CCCCCCCC",
    "....bbbbbbbb",
    "....cccccccc",
    "....wwwwwwgw",
    "....wwwwwwww",
    "....wwwwwwgw",
    "....wwwwwwww",
    "....wwwwwwgw",
    "....llllllll",
])

# ---------------- 金屬類 ----------------
art("can", [
    "",
    "...ssssssssss",
    "..sSSSSSSSSSSs",
    "..ssssssssssss",
    "..rrrrrrrrrrrr",
    "..rwrrrrrrrrrr",
    "..rwrrooorrrrr",
    "..rwrooooorrrr",
    "..rwrrooorrrrr",
    "..rrrrrrrrrrrR",
    "..rrrrrrrrrrrR",
    "..ssssssssssss",
    "..SsSsSsSsSsSS",
    "...SSSSSSSSSS",
])
art("sodacan", [
    "",
    "....ssssssss",
    "...sssggssss",
    "...SSSSSSSSSS",
    "...bbbbbbbbbb",
    "...bwbbbbbbbB",
    "...bwbbwwwbbB",
    "...bwbwbbbwbB",
    "...bwwbbbbbbB",
    "...bwbbbbbbbB",
    "...bbbbbbbbbB",
    "...SSSSSSSSSS",
    "....ssssssss",
])
art("screw", [
    "",
    "...ssssssssss",
    "...ssddddddss",
    "...SSSSSSSSSS",
    "......sSS",
    ".....SsSSS",
    "......sSS",
    ".....SsSSS",
    "......sSS",
    ".....SsSSS",
    "......sSS",
    ".....SsSSS",
    "......sS",
    ".......S",
])
art("spoon", [
    "",
    "..........ssss",
    ".........ssssSS",
    "........swsssSS",
    "........sssssSS",
    "........ssssSSS",
    ".........SSSSS",
    "........sS",
    ".......sS",
    "......sS",
    ".....sS",
    "....sS",
    "...ssS",
    "..ssS",
    "..sS",
])

# ---------------- 玻璃類 ----------------
art("winebottle", [
    "......nnnn",
    "......nnnn",
    "......DDDD",
    "......GLGD",
    "......GLGD",
    ".....GLGGDD",
    "....GGLGGGDD",
    "...GGLGGGGGDD",
    "...GLwwwwwwwD",
    "...GLwrrrrrwD",
    "...GLwwwwwwwD",
    "...GLGGGGGGGD",
    "...GGGGGGGGGD",
    "...DDDDDDDDDD",
])
art("jar", [
    "",
    "....YYYYYYYY",
    "....YyyyyyyY",
    "....kkkkkkkk",
    "...cwcccccccc",
    "..cwccccccccc",
    "..cwrrrrrrrrRc",
    "..cwrwwwwwwrRc",
    "..cwrwrrrrwrRc",
    "..cwrwwwwwwrRc",
    "..cwrrrrrrrrRc",
    "..ccRRRRRRRRcc",
    "...cccccccccc",
])

# ---------------- 廚餘 ----------------
art("banana", [
    "",
    "......NN",
    "......NN",
    ".....yyyy",
    "....yyyyyy",
    "....yYyyYy",
    "...yykyykyy",
    "..yyk.yk.yyy",
    "..yk..yk..yy",
    ".yyk..yk..kyy",
    ".yk...yk...yy",
    ".yk...yy...ky",
    ".N....NN....N",
])
art("apple", [
    ".......N",
    ".......NGG",
    ".......NGG",
    ".....rrrrrr",
    "....rrwrrrrr",
    "....rrrrrrRr",
    ".....eeeeee",
    "......eeze",
    "......eeee",
    "......ezee",
    ".....eeeeee",
    "....rrrrrrrr",
    "....rrrrrrRR",
    ".....RRRRRR",
])
art("rice", [
    "",
    ".......ww",
    "......wwww",
    ".....wwwwww",
    ".....wwwwlw",
    "....wwwwwwww",
    "....wwwwwwlw",
    "...wwwwwwwwww",
    "...wwwDDDDwww",
    "..wwwwDDDDwwww",
    "..wwwwDDDDwwlw",
    ".wwwwwDDDDwwwww",
    ".lllllDDDDlllll",
])
art("veggie", [
    "",
    ".......LLL",
    ".....LLLLLL",
    "....LLLDLLLL",
    "...LLDLDLDLLL",
    "...LLLDDDLLLL",
    "..LLDLLDLLDLLL",
    "..LLLDLDLDLLLL",
    "..LLLLDDDLLLLL",
    "...LLDLDLDLLL",
    "...LLLLDLLLL",
    "....LLLDLLL",
    "......GDG",
    ".......G",
    ".......G",
])
art("watermelon", [
    "",
    "",
    "",
    "",
    "..rrrrrrrrrrrr",
    "..rrzrrrrrzrrr",
    "..rrrrrzrrrrrr",
    "...rrzrrrrzrr",
    "...rrrrrrrrrr",
    "....wwwwwwww",
    "....GGGGGGGG",
    ".....DDDDDD",
])
art("eggshell", [
    "",
    "....eeee",
    "...eweeee",
    "..eweeeeee",
    "..e.e.e.e.e",
    "",
    "",
    "....e.e.e.e.e",
    "....eeeeeeeee",
    "...eeeeeeeeeee",
    "...eeeeeeeeeee",
    "...teeeeeeeeet",
    "....teeeeeeet",
    ".....ttttttt",
])
art("tealeaf", [
    "",
    "..........GG",
    ".........GLLG",
    "........GLLG",
    "........DGD",
    "",
    "",
    ".....DGGD",
    "...DGGDDGGDD",
    "..GGDDGGDDGGD",
    ".DGGDGGDDGGDDG",
    ".DDGGDDGGDGGDD",
    "..nnnnnnnnnnnn",
])
art("bread", [
    "",
    "...nnnnnnnnnn",
    "..nnnnnnnnnnnn",
    ".nneeeeeeeeeenn",
    ".neeeeeeeeeeeen",
    ".neeeeeeeeeeeen",
    "..neeeeeeeeeen",
    "..neeeeteeeeen",
    "..neeeeeeeeeen",
    "..neeteeeeeeen",
    "..neeeeeeeteen",
    "..neeeeeeeeeen",
    "..nnnnnnnnnnnn",
])

# ---------------- 一般垃圾 ----------------
art("tissue", [
    "",
    ".......ww",
    "......wwlw",
    ".....wlwwlw",
    ".....wwwlww",
    "..CCCCwwwwCCCC",
    "..CCCCkkkkCCCC",
    "..CcCCCCCCCCcC",
    "..CCCcCCCCcCCC",
    "..CCCCcCCcCCCC",
    "..CCCCCccCCCCC",
    "..CCCCCCCCCCCC",
    "..bbbbbbbbbbbb",
])
art("mask", [
    "",
    "",
    "",
    "....cccccccc",
    ".kkcccccccccckk.",
    "k..CCCCCCCCCC..k",
    "k..cccccccccc..k",
    "k..CCCCCCCCCC..k",
    "k..cccccccccc..k",
    ".kkcccccccccckk.",
    "....cccccccc",
])
art("receipt", [
    "",
    "...wwwwwwwwwl",
    "...wrrrrrrrrl",
    "...wwwwwwwwwl",
    "...wggwgggggl",
    "...wwwwwwwwwl",
    "...wgggwgggwl",
    "...wwwwwwwwwl",
    "...wggggwgggl",
    "...wwwwwwwwwl",
    "...wzwzzwzwzl",
    "...wzwzzwzwzl",
    "...wwwwwwwwwl",
    "...w.w.w.w.w",
])
art("bandage", [
    "",
    "",
    "",
    "",
    "..tttttttttttt",
    ".tttteeeeeetttt",
    ".tntteeeeeettnt",
    ".tttteeeeeetttt",
    ".tntteeeeeettnt",
    ".tttteeeeeetttt",
    "..tttttttttttt",
])
art("bone", [
    "",
    "",
    "",
    "",
    "..ee........ee",
    ".eeee......eeee",
    ".eeeeeeeeeeeeet",
    ".teeeeeeeeeeeet",
    ".eeet......ttet",
    "..et........tt",
])
art("coconut", [
    "",
    "",
    "",
    "",
    "...wwwwwwwwww",
    "..nwwtttttwwwn",
    "..nnwwwwwwwwnn",
    "..nnNnnnNnnnNn",
    "...nnNnnnnNnn",
    "...NnnnNnnnnN",
    "....nnNnnnnn",
    ".....NNNNNN",
])
art("bowl", [
    "",
    "",
    "",
    "",
    "",
    "..llllllllllll",
    "..wwwwwwkwwwww",
    "..bbbbbbbkbbbb",
    "...wwwwwkwwww",
    "...wwwwwwkwww",
    "....wwwwkwww",
    ".....wwwwww..w",
    "......llll..ww",
    "...........www",
])
art("mirror", [
    "",
    "....YYYYYY",
    "...YccccccY",
    "..YcwcccwccY",
    "..YccwcwcccY",
    "..YwwcwccwwY",
    "..YccwcwcccY",
    "..YcwcccwccY",
    "...YccccccY",
    "....YYYYYY",
    ".......nn",
    "......nn",
    ".....nn",
    "....nn",
])

# ---------------- 特殊回收 ----------------
art("battery", [
    "",
    ".......ss",
    ".....ssssss",
    ".....YYYYYY",
    ".....YwYYYY",
    ".....YYYYYY",
    ".....GGGGGG",
    ".....GGGwGG",
    ".....GGwwwG",
    ".....GGGwGG",
    ".....GGGGGG",
    ".....GGGGGG",
    ".....DDDDDD",
    ".....ssssss",
])
art("bulb", [
    "",
    "......yyyy",
    "....yyyyyyyy",
    "...yywyyyyyyy",
    "...ywyyoooyyy",
    "...yyyyoyoyyy",
    "...yyyyyoyyyy",
    "....yyyyoyyy",
    ".....yyyyyy",
    ".....ssssss",
    ".....SSSSSS",
    ".....ssssss",
    "......SSSS",
    ".......dd",
])
art("phone", [
    "",
    "....dddddddd",
    "....dBBBBBBd",
    "....dBrByBGd",
    "....dBBBBBBd",
    "....dBGBCBrd",
    "....dBBBBBBd",
    "....dBcBBBBd",
    "....dBBcBBBd",
    "....dBBBcBBd",
    "....dBBBBBBd",
    "....dddddddd",
    "....dddssddd",
    "....dddddddd",
])
art("thermometer", [
    "",
    ".......cc",
    "......cwcc",
    "......cgcc",
    "......cwcc",
    "......cgSc",
    "......cwSc",
    "......cgSc",
    "......cwSc",
    "......cgSc",
    "......cwSc",
    ".....cSSSSc",
    ".....SwSSSS",
    ".....SSSSSS",
    "......SSSS",
])


# ---------------- 用程式畫的圖示 ----------------
def chopsticks():
    g = blank()
    for i in range(11):
        r = 2 + i
        for c, ch in ((11 - i, "t"), (12 - i, "n"), (14 - i, "t"), (15 - i, "n")):
            put(g, r, c, ch)
    for i in (4, 5, 6):  # 紙套
        r = 2 + i
        for c in range(11 - i, 16 - i):
            put(g, r, c, "r" if i != 5 else "w")
    return ["".join(r) for r in g]


def toothbrush():
    return [
        "",
        "",
        "",
        "",
        "...........cwcw",
        "...........cwcw",
        "...........cwcw",
        "...........wwww",
        ".CCCCCCCCCCCCCC",
        ".CbbbbCCCCCCCCC",
        ".CCCCCC",
    ]


def shell():
    g = blank()
    widths = [6, 10, 12, 14, 14, 12, 10, 8, 6]
    for i, w in enumerate(widths):
        r = 2 + i
        start = 8 - w // 2
        for c in range(start, start + w):
            put(g, r, c, "p" if (c % 2 == 0) else "P")
    for r in (11, 12):
        for c in range(5, 11):
            put(g, r, c, "p")
    return ["".join(r) for r in g]


art("chopsticks", chopsticks())
art("toothbrush", toothbrush())
art("shell", shell())


def outline(rows):
    """在填色外圍補上描邊；超出畫面的部分略過。"""
    g = [list(r) for r in rows]
    out = [row[:] for row in g]
    for r in range(N):
        for c in range(N):
            if g[r][c] != ".":
                continue
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                rr, cc = r + dr, c + dc
                if 0 <= rr < N and 0 <= cc < N and g[rr][cc] not in ".k":
                    out[r][c] = "k"
                    break
    return ["".join(r) for r in out]


def build():
    icons = {k: outline(v) for k, v in ICONS.items()}
    for name, rows in icons.items():
        assert len(rows) == N and all(len(r) == N for r in rows), name
        bad = {ch for r in rows for ch in r} - set(PALETTE) - {"."}
        assert not bad, (name, bad)
    js = (
        "// 由 tools/pixel_icons.py 產生，請勿直接修改\n"
        "const PixelIcons = " + json.dumps({"palette": PALETTE, "icons": icons}, ensure_ascii=False, indent=1) + ";\n"
    )
    (ROOT / "frontend/js/pixel-icons.js").write_text(js, encoding="utf-8")
    return icons


def preview(icons, names=None, labels=None):
    from PIL import Image, ImageDraw, ImageFont

    names = names or list(icons)
    scale, cols = 8, 8
    cell = N * scale + 40
    rows = (len(names) + cols - 1) // cols
    img = Image.new("RGB", (cols * cell, rows * cell), "#20264d")
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", 16)
    except OSError:
        font = ImageFont.load_default()
    for i, name in enumerate(names):
        ox, oy = (i % cols) * cell + 20, (i // cols) * cell + 8
        for r, row in enumerate(icons[name]):
            for c, ch in enumerate(row):
                if ch != ".":
                    d.rectangle([ox + c * scale, oy + r * scale, ox + (c + 1) * scale - 1, oy + (r + 1) * scale - 1], fill=PALETTE[ch])
        d.text((ox, oy + N * scale + 2), (labels or {}).get(name, name), fill="#f4f1de", font=font)
    out = ROOT / "docs/icons-preview.png"
    img.save(out)
    return out


if __name__ == "__main__":
    icons = build()
    items = json.loads((ROOT / "backend/data/items.json").read_text(encoding="utf-8"))["items"]
    missing = [i["id"] for i in items if i["id"] not in icons]
    print("圖示數量：", len(icons), "缺少：", missing)
    order = [i["id"] for i in items if i["id"] in icons] + [k for k in icons if k not in {i["id"] for i in items}]
    print("預覽：", preview(icons, order, {i["id"]: i["name"] for i in items}))
