# EcoPop 資料庫設計（MongoDB Atlas）

資料庫名稱預設為 `ecopop`，共 4 個集合（collection）。所有文件的 `_id` 都是 uuid 字串，程式啟動時會自動建立索引。

題庫（`backend/data/items.json`）與關卡設定（`backend/data/levels.json`）屬於「遊戲內容」，跟程式一起版本控管，不放進資料庫。

## 關聯圖

```
users ──┬──< progress        （一位玩家 × 每一關 一筆最佳紀錄）
        ├──< game_sessions   （一位玩家 × 每一場遊戲 一筆）
        └──< friendships >── users   （from → to，好友邀請與好友關係）
```

## 1. users：使用者帳號

| 欄位 | 型別 | 說明 |
|---|---|---|
| `_id` | string | 使用者 id |
| `username` | string | 登入帳號（小寫，3～20 字元英數或底線），唯一索引 |
| `displayName` | string | 暱稱，顯示在好友排行 |
| `passwordHash` | string | Werkzeug `generate_password_hash` 產生的雜湊（scrypt），不存明碼 |
| `createdAt` | date | 註冊時間 |

索引：`username`（unique）

## 2. progress：每關最佳紀錄

| 欄位 | 型別 | 說明 |
|---|---|---|
| `_id` | string | |
| `userId` | string | 對應 `users._id` |
| `level` | int | 關卡編號 1～10 |
| `bestScore` | int | 過關時的最高分 |
| `stars` | int | 最高星數 0～3 |
| `taskDone` | bool | 是否完成過該關任務 |
| `cleared` | bool | 是否過關過（決定下一關是否解鎖） |
| `plays` | int | 遊玩次數 |
| `updatedAt` | date | 最後更新時間 |

索引：`(userId, level)`（unique）

星數規則（後端 `game_data.compute_stars` 計算，不採信前端）：
- 沒過關：0 顆
- 過關且分數 ≥ 第一門檻：+1
- 分數 ≥ 第二門檻：+1
- 完成關卡任務：+1

## 3. game_sessions：每場遊戲紀錄

| 欄位 | 型別 | 說明 |
|---|---|---|
| `_id` | string | 場次 id |
| `userId` | string | 對應 `users._id` |
| `level` | int | 關卡 |
| `score` / `win` / `shots` / `maxCombo` / `durationSec` | | 分數、是否過關、發射次數、單次最多消除數、遊玩秒數 |
| `stats` | object | 各分類統計，例如 `{"food": {"shot": 10, "popped": 8, "dropped": 3, "mistakes": 1}, ...}` |
| `confusions` | array | 分類錯誤明細，例如 `[{"item": "receipt", "near": "paper"}]`（把發票放到紙類旁邊） |
| `stars` / `taskDone` | | 這一場的星數與任務結果 |
| `createdAt` | date | |

索引：`(userId, createdAt desc)`

## 4. friendships：好友邀請與好友關係

| 欄位 | 型別 | 說明 |
|---|---|---|
| `_id` | string | 邀請 id |
| `from` | string | 送出邀請的使用者 id |
| `to` | string | 收到邀請的使用者 id |
| `status` | string | `pending`（等待回覆）或 `accepted`（已是好友） |
| `createdAt` / `acceptedAt` | date | |

索引：`(from, to)`（unique）、`(to, status)`

流程：A 邀請 B → 新增 `{from: A, to: B, status: pending}` → B 接受後改成 `accepted`；B 婉拒或任一方刪除好友就刪掉該筆文件。若 B 也對 A 送出邀請，系統直接讓雙方成為好友。
