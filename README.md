# 分類泡泡龍 EcoPop

> 靜宜大學資管系　動態網頁設計期末專題｜團隊 Sumi Sumi

把「垃圾分類」融入泡泡龍玩法：泡泡上是各種垃圾，**同分類**相連 3 個以上就會消除。玩家要先判斷垃圾屬於哪一類，才能順利過關，邊玩邊學會正確分類。

## 功能

- 10 個關卡，分類數量、起始排數、子彈數逐關增加；第 2 關起每 20 秒天花板下降一排
- 星數制度：每關 3 顆星，前 2 顆看分數門檻，第 3 顆要完成關卡任務（指定分類消除數、單次消除數、步數限制、掉落數、錯誤上限）
- 帳號系統：註冊、登入，進度與星數存在 MongoDB，換裝置也能繼續玩
- 好友功能：搜尋帳號、送出／接受邀請、好友星數排行
- 新手教學：第一次進入自動開啟，分 4 步——遊戲目標、認識 7 大分類（39 種垃圾的圖示與丟法，標出易錯／陷阱題）、6 題分類小測驗、操作方式；之後可從選單「新手教學」重看
- 關卡說明會列出本關所有會出現的垃圾圖示，第 7 關起拿掉顏色提示也能先認識
- 分類顏色提示：第 1～6 關泡泡外圈顯示分類顏色，第 7 關起拿掉，要靠圖示自己判斷
- 發射器下方顯示目前與下一顆泡泡的名稱；選單有「分類圖鑑」可查詢 39 種常見垃圾
- 手繪像素圖示：39 種垃圾各畫一張 16×16 像素圖，一眼認得是什麼物品；不依賴 emoji，任何電腦、手機看到的都一樣（總表見 `docs/icons-preview.png`）
- 像素風介面與泡泡、發射與消除特效、合成音效；支援滑鼠、鍵盤與手機觸控

## 技術架構

| 項目 | 使用技術 |
|---|---|
| 遊戲前端 | HTML、CSS、JavaScript（Canvas 繪製遊戲，無框架） |
| 後端 | Python + Flask（Blueprint 分模組） |
| 資料庫 | MongoDB Atlas（PyMongo） |
| 帳號驗證 | Flask Session、Werkzeug 密碼雜湊 |
| 開發與佈署 | VS Code、Git / GitHub、Render |

```
┌───────────────────────┐   fetch (JSON)    ┌────────────────────────┐   PyMongo   ┌──────────────────┐
│ 前端 frontend/        │ ────────────────> │ 後端 backend/ (Flask)  │ ──────────> │ MongoDB Atlas    │
│ ・index.html 單頁應用 │ <──────────────── │ ・auth   帳號／Session │             │ ・users          │
│ ・game.js Canvas 遊戲 │   Session Cookie  │ ・game   進度／星數    │             │ ・progress       │
│ ・app.js 頁面流程     │                   │ ・friends 好友         │             │ ・game_sessions  │
└───────────────────────┘                   └────────────────────────┘             │ ・friendships    │
                                                                                   └──────────────────┘
```

## 資料夾結構

```
EcoPop/
├── backend/
│   ├── app.py          Flask 進入點，提供 API 與前端檔案
│   ├── config.py       讀取環境變數 / .env
│   ├── db.py           MongoDB 連線、索引；本機測試用的記憶體資料庫
│   ├── auth.py         註冊、登入、登出
│   ├── game.py         題庫、進度、遊戲結果 API
│   ├── friends.py      好友搜尋、邀請、排行
│   ├── game_data.py    星數與任務判定
│   └── data/
│       ├── items.json  垃圾分類題庫（7 類、39 種物品）
│       └── levels.json 10 關設定
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── api.js      呼叫後端 API
│       ├── pixel-icons.js 像素圖示資料（由 tools/pixel_icons.py 產生）
│       ├── sprites.js  像素泡泡與圖示繪製、音效
│       ├── game.js     遊戲核心（瞄準、反彈、吸附、消除、掉落）
│       ├── tutorial.js 新手教學（分類介紹、小測驗、操作說明）
│       └── app.js      登入、選關、結算、好友、圖鑑
├── tools/
│   ├── pixel_icons.py  像素圖示原稿，產生 pixel-icons.js 與預覽總表
│   ├── build_demo.py   產生單檔試玩版
│   └── demo/mock-api.js 試玩版用的瀏覽器端模擬 API
├── demo/ecopop-demo.html 試玩版（直接用瀏覽器打開）
├── docs/
│   ├── database.md     資料庫設計
│   └── icons-preview.png 39 種像素圖示總表
├── requirements.txt
├── render.yaml         Render 佈署設定
└── .env.example
```

## 快速試玩（不用安裝）

直接用瀏覽器打開 `demo/ecopop-demo.html` 就能玩。試玩版把前端和模擬 API 打包成一個檔案，進度存在瀏覽器裡；好友功能需要伺服器，試玩版無法使用。上方工具列可「解鎖全部關卡」或「重置進度」（重置後會再看到一次新手教學）。

修改前端或題庫後，執行 `python tools/build_demo.py` 重新產生試玩版。

## 本機執行

需要 Python 3.10 以上。

```bash
# 1. 建立虛擬環境並安裝套件
python -m venv .venv
# Windows：.venv\Scripts\activate　　macOS / Linux：source .venv/bin/activate
pip install -r requirements.txt

# 2. 設定環境變數
cp .env.example .env      # Windows 用 copy .env.example .env
# 編輯 .env，填入 SECRET_KEY 與 MONGODB_URI（MONGODB_URI 可以先留空）

# 3. 啟動
python backend/app.py
```

打開瀏覽器到 <http://localhost:5000> 就能註冊開始玩。

- `MONGODB_URI` 留空時會使用記憶體資料庫，方便先試玩，但重開伺服器資料就會消失。

## 設定 MongoDB Atlas

1. 到 [MongoDB Atlas](https://www.mongodb.com/atlas) 建立免費的 M0 叢集
2. Database Access：新增資料庫使用者（帳號、密碼）
3. Network Access：加入 `0.0.0.0/0`（讓 Render 可以連線）
4. Connect → Drivers → 複製連線字串，把 `<password>` 換成密碼，填到 `.env` 的 `MONGODB_URI`

第一次啟動時程式會自動建立集合與索引，不需要手動建表。資料表設計請看 [docs/database.md](docs/database.md)。

## 佈署到 Render

1. 把專案推到 GitHub
2. Render → New → Blueprint，選這個 repo（會讀取 `render.yaml`）
3. 在 Render 的 Environment 填入 `MONGODB_URI`
4. 部署完成後就能用 Render 給的網址遊玩

手動建立 Web Service 也可以：Build Command `pip install -r requirements.txt`，Start Command `gunicorn --chdir backend --workers 2 --bind 0.0.0.0:$PORT app:app`。正式環境（`FLASK_ENV=production`）一定要設定 `MONGODB_URI`。

## API 一覽

| 方法 | 路徑 | 說明 | 需登入 |
|---|---|---|---|
| POST | `/api/auth/register` | 註冊 `{username, password, displayName}` | |
| POST | `/api/auth/login` | 登入 `{username, password}` | |
| POST | `/api/auth/logout` | 登出 | |
| GET | `/api/auth/me` | 目前登入的使用者 | |
| GET | `/api/game/data` | 分類、題庫、關卡設定 | |
| GET | `/api/game/progress` | 各關星數、最高分、已解鎖關卡 | ✔ |
| POST | `/api/game/result` | 送出一場遊戲結果，後端計算星數並保留最佳紀錄 | ✔ |
| GET | `/api/game/history` | 最近 20 場紀錄 | ✔ |
| GET | `/api/friends` | 好友星數排行（含自己） | ✔ |
| GET | `/api/friends/search?q=` | 依帳號開頭搜尋 | ✔ |
| POST | `/api/friends/request` | 送出好友邀請 `{username}` | ✔ |
| GET | `/api/friends/requests` | 收到的邀請 | ✔ |
| POST | `/api/friends/respond` | 回覆邀請 `{requestId, accept}` | ✔ |
| DELETE | `/api/friends/<username>` | 刪除好友 | ✔ |

## 遊戲規則細節

- **消除**：射出的泡泡和相連的同分類泡泡合計 3 個以上就消除，沒連到天花板的泡泡會一起掉落。
- **計分**：消除每顆 10 分（一次超過 3 顆，每多一顆再加 15 分）、掉落每顆 20 分、過關 300 分；有子彈限制的關卡，剩下的子彈每發 20 分。
- **分類錯誤**：射出的泡泡黏上去時，碰到的鄰居全都是別的分類，就算一次分錯。遊戲中不會提示，只在背景記錄，用於「錯誤分類不超過 N 次」任務和結算的分類正確率。
- **天花板下降**：第 2 關起每 20 秒天花板往下推一排，右下角 DROP 會倒數，最後 5 秒變紅；開啟對話框時會暫停計時。泡泡碰到紅色底線就失敗。
- **操作**：滑鼠移動瞄準、點擊發射；空白鍵或點左下角 NEXT 交換泡泡；方向鍵也能瞄準，↑ 或 Enter 發射。

## 題庫來源

分類規則依環境部與台北市環保局公開的垃圾分類資訊整理（`backend/data/items.json`）。各縣市細節可能不同，例如紙容器、廚餘的收法，請以居住地環保局公告為準。新增物品要在 `items.json` 加一筆（`difficulty` 1～3 決定從第幾關開始出現），並在 `tools/pixel_icons.py` 用同樣的 id 畫一張 16×16 圖示，再執行 `python tools/pixel_icons.py` 與 `python tools/build_demo.py`。

## 團隊成員

| 職稱 | 姓名 | 學號 |
|---|---|---|
| 隊長 | 楊承智 | 411312359 |
| 組員 | 張伊傑 | 411316337 |
| 組員 | 陳若綺 | |
| 組員 | 林憲墉 | |
