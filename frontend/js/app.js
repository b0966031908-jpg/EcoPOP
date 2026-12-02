// ===== EcoPop 頁面流程：登入 → 選關 → 遊戲 → 結算（AI 分析）→ 好友 =====
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const state = {
  user: null,
  data: null,        // 題庫與關卡
  progress: null,    // { levels: {no: {...}}, unlocked, totalStars }
  game: null,
  level: null,
  authMode: "login",
};

function show(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  $(`#view-${view}`).classList.remove("hidden");
  document.body.classList.toggle("in-game", view === "game");
  window.scrollTo(0, 0);
  if (view === "game") fitCanvas();
}

function openModal(html) {
  $("#modal-card").innerHTML = html;
  $("#modal").classList.remove("hidden");
  if (state.game) state.game.paused = true;   // 對話框開著時，暫停天花板計時
}
function closeModal() {
  $("#modal").classList.add("hidden");
  if (state.game) state.game.paused = false;
}

function starsHtml(n, total = 3) {
  return Array.from({ length: total }, (_, i) => `<span class="${i < n ? "on" : ""}">★</span>`).join("");
}

function catChip(c) {
  return `<span class="chip"><i style="background:${c.color}"></i>${esc(c.name)}</span>`;
}

// ---------- 登入／註冊 ----------
function setAuthMode(mode) {
  state.authMode = mode;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === mode));
  document.querySelectorAll(".register-only").forEach((el) => el.classList.toggle("hidden", mode !== "register"));
  $("#auth-submit").textContent = mode === "login" ? "登入" : "建立帳號";
  $("#auth-form [name=password]").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("#auth-error").textContent = "";
}

async function onAuthSubmit(e) {
  e.preventDefault();
  const f = e.target;
  const btn = $("#auth-submit");
  btn.disabled = true;
  $("#auth-error").textContent = "";
  try {
    const username = f.username.value.trim();
    const password = f.password.value;
    const res = state.authMode === "login"
      ? await API.login(username, password)
      : await API.register(username, password, f.displayName.value.trim());
    state.user = res.user;
    f.reset();
    await enterLevels();
  } catch (err) {
    $("#auth-error").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

async function logout() {
  await API.logout().catch(() => {});
  state.user = null;
  show("auth");
}

// ---------- 關卡選擇 ----------
async function loadProgress() {
  const p = await API.progress();
  state.progress = { ...p, levels: Object.fromEntries(p.levels.map((l) => [l.level, l])) };
}

async function enterLevels() {
  $("#player-name").textContent = state.user.displayName;
  await loadProgress();
  renderLevels();
  show("levels");
  refreshRequestBadge();
  Tutorial.maybeAutoOpen();
}

function renderLevels() {
  const { levels, unlocked, totalStars } = state.progress;
  $("#total-stars").textContent = totalStars;
  $("#level-grid").innerHTML = state.data.levels.map((lv) => {
    const p = levels[lv.no] || {};
    const locked = lv.no > unlocked;
    return `
      <button class="level-card ${locked ? "locked" : ""}" data-level="${lv.no}" ${locked ? "disabled" : ""}>
        <span class="level-no">${locked ? "🔒" : String(lv.no).padStart(2, "0")}</span>
        <span class="level-name">${esc(lv.name)}</span>
        <span class="stars">${starsHtml(p.stars || 0)}</span>
        <span class="level-task">★3：${esc(lv.task.text)}</span>
        <span class="level-best">BEST ${p.bestScore || 0}</span>
      </button>`;
  }).join("");
}

function levelIntro(no) {
  const lv = state.data.levels.find((l) => l.no === no);
  const cats = lv.categories.map((id) => state.data.categories.find((c) => c.id === id));
  const p = state.progress.levels[no] || {};
  openModal(`
    <h2>第 ${lv.no} 關｜${esc(lv.name)}</h2>
    <div class="stars" style="font-size:26px">${starsHtml(p.stars || 0)}</div>
    <p>本關會出現的垃圾：</p>
    <div class="intro-items">
      ${cats.map((c) => `
        <div class="intro-cat">
          ${catChip(c)}
          <span>${state.data.items
            .filter((i) => i.category === c.id && i.difficulty <= lv.maxDifficulty)
            .map((i) => `<img class="px" src="${Sprites.bubbleImage(i, lv.hint ? c.color : undefined)}" width="40" height="40" title="${esc(i.name)}" alt="${esc(i.name)}">`)
            .join("")}</span>
        </div>`).join("")}
    </div>
    <ul class="intro-list">
      <li>★1：過關且分數達 <b>${lv.starScores[0]}</b></li>
      <li>★2：分數達 <b>${lv.starScores[1]}</b></li>
      <li>★3：${esc(lv.task.text)}</li>
      ${lv.dropSeconds ? `<li>每 ${lv.dropSeconds} 秒天花板會下降一排（右下角 DROP 倒數）</li>` : `<li>這一關天花板不會下降，慢慢來</li>`}
      ${lv.shotLimit ? `<li>本關只有 <b>${lv.shotLimit}</b> 發子彈</li>` : ""}
      ${lv.hint ? `<li>提示模式：泡泡外圈顏色代表分類</li>` : `<li>沒有顏色提示，要靠自己判斷分類！</li>`}
    </ul>
    <p class="muted" style="font-size:13px">操作：移動滑鼠（或手指）瞄準，點擊發射；按空白鍵或點左下角「NEXT」交換泡泡。</p>
    <div class="actions">
      <button class="btn btn-ghost" data-act="close">返回</button>
      <button class="btn btn-primary" data-act="start" data-level="${lv.no}">開始遊戲</button>
    </div>`);
}

// ---------- 遊戲 ----------
// 依畫布區塊剩下的空間，算出 2:3 的最大尺寸（含 4px 外框），桌機最多放大到 440px 寬
function fitCanvas() {
  const box = $(".canvas-box"), cv = $("#game-canvas");
  if (!box.clientHeight) return;
  const s = Math.min((box.clientWidth - 8) / 400, (box.clientHeight - 8) / 600, 1.1);
  cv.style.width = `${Math.floor(400 * s) + 8}px`;
  cv.style.height = `${Math.floor(600 * s) + 8}px`;
}
new ResizeObserver(fitCanvas).observe(document.querySelector(".canvas-box"));
let toastTimer = null;
function toast(text) {
  const el = $("#game-toast");
  el.textContent = text;
  el.classList.remove("hidden");
  el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2400);
}

function startGame(no) {
  closeModal();
  state.game?.destroy();
  const lv = state.data.levels.find((l) => l.no === no);
  state.level = lv;
  $("#hud-level").textContent = lv.no;
  $("#hud-shots-label").textContent = lv.shotLimit ? "剩餘" : "發射";
  $("#game-legend").innerHTML = lv.categories
    .map((id) => catChip(state.data.categories.find((c) => c.id === id))).join("");
  $("#game-toast").classList.add("hidden");
  show("game");

  state.game = new EcoPopGame($("#game-canvas"), state.data, lv, {
    onHud(h) {
      $("#hud-score").textContent = h.score;
      $("#hud-shots").textContent = h.shotsLeft ?? h.shots;
      const task = $("#hud-task");
      task.textContent = (h.task.done && !h.task.fail ? "✔ " : "") + h.task.text;
      task.classList.toggle("done", h.task.done && !h.task.fail);
      renderNowBar(h);
    },
    onToast: toast,
    onEnd: onGameEnd,
  });
}

// 發射器下方顯示目前與下一顆泡泡的名稱；提示關卡另外標出分類
function renderNowBar(h) {
  const label = (item) => {
    if (!item) return "-";
    const cat = state.data.categories.find((c) => c.id === item.category);
    return h.hint ? `${item.name}・${cat.name}` : item.name;
  };
  const setImg = (el, item) => {
    if (item) { el.src = Sprites.bubbleImage(item); el.alt = item.name; el.classList.remove("hidden"); }
    else el.classList.add("hidden");
  };
  $("#now-name").textContent = label(h.current);
  $("#next-name").textContent = h.next ? h.next.name : "-";
  setImg($("#now-img"), h.current);
  setImg($("#next-img"), h.next);
}

function quitGame() {
  state.game?.destroy();
  state.game = null;
  renderLevels();
  show("levels");
}

async function onGameEnd(result) {
  const lv = state.level;
  const accuracy = result.shots ? Math.round(((result.shots - result.mistakes) / result.shots) * 100) : 100;
  openModal(`
    <h2 class="result-title ${result.win ? "win" : "lose"}">${result.win ? "過關！" : "挑戰失敗"}</h2>
    ${result.reason ? `<p class="muted">${esc(result.reason)}</p>` : ""}
    <div class="result-stars" id="result-stars">${starsHtml(0)}</div>
    <div class="result-grid">
      <span>分數</span><b>${result.score}</b>
      <span>發射次數</span><b>${result.shots}</b>
      <span>單次最多消除</span><b>${result.maxCombo}</b>
      <span>分類正確率</span><b>${accuracy}%</b>
      <span>任務</span><span id="result-task">${esc(lv.task.text)}</span>
    </div>
    <p class="save-status muted loading" id="save-status">正在儲存成績</p>
    <div class="actions">
      <button class="btn btn-ghost" data-act="menu">回選單</button>
      <button class="btn" data-act="retry" data-level="${lv.no}">再玩一次</button>
      ${result.win && lv.no < state.data.levels.length ? `<button class="btn btn-primary" data-act="start" data-level="${lv.no + 1}" id="btn-next" disabled>下一關</button>` : ""}
    </div>`);

  try {
    const res = await API.submitResult(result);
    $("#result-stars").innerHTML = starsHtml(res.stars);
    $("#result-task").innerHTML = res.taskDone ? `<span style="color:var(--green)">✔ 完成</span>` : `<span class="muted">未完成</span>`;
    state.progress.unlocked = res.unlocked;
    state.progress.totalStars = res.totalStars;
    const prev = state.progress.levels[lv.no] || { level: lv.no, stars: 0, bestScore: 0 };
    state.progress.levels[lv.no] = {
      ...prev,
      stars: Math.max(prev.stars, res.stars),
      bestScore: result.win ? Math.max(prev.bestScore, result.score) : prev.bestScore,
      cleared: prev.cleared || result.win,
    };
    const next = $("#btn-next");
    if (next) next.disabled = false;
    setSaveStatus(res.newRecord ? "🏆 新紀錄！成績已儲存" : "成績已儲存", res.newRecord);
  } catch (err) {
    setSaveStatus(`成績沒有存到：${err.message}`);
    if (err.status === 401) setTimeout(logout, 1200);
  }
}

function setSaveStatus(text, highlight = false) {
  const el = $("#save-status");
  if (!el) return;  // 玩家已關掉視窗
  el.classList.remove("loading");
  el.classList.toggle("muted", !highlight);
  el.classList.toggle("highlight", highlight);
  el.textContent = text;
}

// ---------- 好友 ----------
async function refreshRequestBadge() {
  try {
    const { requests } = await API.requests();
    const b = $("#req-badge");
    b.textContent = requests.length;
    b.classList.toggle("hidden", !requests.length);
  } catch (e) { /* 略過 */ }
}

async function openFriends() {
  show("friends");
  $("#search-results").innerHTML = "";
  await Promise.all([renderRequests(), renderBoard()]);
}

async function renderRequests() {
  const { requests } = await API.requests();
  $("#request-list").innerHTML = requests.length
    ? requests.map((r) => `
      <li><span class="who">${esc(r.displayName)}<small>@${esc(r.username)}</small></span>
        <span class="actions">
          <button class="btn btn-small btn-primary" data-act="accept" data-id="${r.requestId}">接受</button>
          <button class="btn btn-small btn-ghost" data-act="decline" data-id="${r.requestId}">婉拒</button>
        </span></li>`).join("")
    : `<li class="muted">目前沒有邀請</li>`;
  refreshRequestBadge();
}

async function renderBoard() {
  const { friends } = await API.friends();
  $("#friend-board").innerHTML = friends.map((f) => `
    <li class="${f.isMe ? "me" : ""}">
      <span class="rank">#${f.rank}</span>
      <span class="who">${esc(f.displayName)}${f.isMe ? "（我）" : ""}<small>@${esc(f.username)}・通過 ${f.cleared} 關</small></span>
      <span class="score">★${f.totalStars}</span>
      ${f.isMe ? "" : `<button class="btn btn-small btn-ghost" data-act="unfriend" data-user="${esc(f.username)}" title="刪除好友">✕</button>`}
    </li>`).join("") + (friends.length === 1 ? `<li class="muted">還沒有好友，搜尋帳號加一個吧！</li>` : "");
}

const RELATION_LABEL = { friend: "已是好友", sent: "已送出", received: "接受邀請", none: "加好友" };

async function onSearch(e) {
  e.preventDefault();
  const q = e.target.q.value.trim();
  const box = $("#search-results");
  try {
    const { users } = await API.searchUsers(q);
    box.innerHTML = users.length
      ? users.map((u) => `
        <li><span class="who">${esc(u.displayName)}<small>@${esc(u.username)}</small></span>
          <button class="btn btn-small ${u.relation === "none" || u.relation === "received" ? "btn-yellow" : ""}"
            data-act="add" data-user="${esc(u.username)}" ${u.relation === "friend" || u.relation === "sent" ? "disabled" : ""}>
            ${RELATION_LABEL[u.relation]}</button></li>`).join("")
      : `<li class="muted">找不到符合的帳號</li>`;
  } catch (err) {
    box.innerHTML = `<li class="muted">${esc(err.message)}</li>`;
  }
}

// ---------- 分類圖鑑 ----------
function openGuide() {
  const { categories, items, source } = state.data;
  openModal(`
    <h2>垃圾分類圖鑑</h2>
    <p class="muted" style="font-size:13px">${esc(source)}</p>
    ${categories.map((c) => `
      <div class="guide-cat">
        <h4>${catChip(c)}<small class="muted">${esc(c.bin)}</small></h4>
        <p class="muted small">${esc(c.rule || "")}</p>
        <div class="guide-items">
          ${items.filter((i) => i.category === c.id).map((i) =>
            `<div><img class="px" src="${Sprites.bubbleImage(i, c.color)}" width="40" height="40" alt=""><span><b>${esc(i.name)}</b>：${esc(i.tip)}</span></div>`).join("")}
        </div>
      </div>`).join("")}
    <div class="actions"><button class="btn btn-primary" data-act="close">關閉</button></div>`);
}

// ---------- 事件綁定 ----------
function bindEvents() {
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => setAuthMode(t.dataset.tab)));
  $("#auth-form").addEventListener("submit", onAuthSubmit);
  $("#btn-logout").addEventListener("click", logout);
  $("#btn-guide").addEventListener("click", openGuide);
  $("#btn-tutorial").addEventListener("click", () => Tutorial.open());
  $("#btn-friends").addEventListener("click", openFriends);
  $("#btn-back-friends").addEventListener("click", async () => { await loadProgress(); renderLevels(); show("levels"); });
  $("#btn-quit").addEventListener("click", confirmQuit);
  $("#btn-swap").addEventListener("click", () => state.game?.swap());
  $("#btn-sound").addEventListener("click", (e) => { e.target.textContent = `音效：${Sfx.toggle() ? "開" : "關"}`; });
  $("#search-form").addEventListener("submit", onSearch);

  $("#level-grid").addEventListener("click", (e) => {
    const card = e.target.closest(".level-card");
    if (card && !card.disabled) levelIntro(Number(card.dataset.level));
  });

  // 對話框按鈕
  $("#modal").addEventListener("click", (e) => {
    if (e.target.id === "modal" && !state.game) return closeModal();
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "close") closeModal();
    if (act === "start" || act === "retry") startGame(Number(btn.dataset.level));
    if (act === "menu") { closeModal(); quitGame(); }
  });

  // 好友列表按鈕
  $("#view-friends").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    btn.disabled = true;
    try {
      const act = btn.dataset.act;
      if (act === "add") {
        const r = await API.sendRequest(btn.dataset.user);
        btn.textContent = r.status === "friend" ? "已是好友" : "已送出";
        if (r.status === "friend") await Promise.all([renderBoard(), renderRequests()]);
        return;
      }
      if (act === "accept" || act === "decline") {
        await API.respond(btn.dataset.id, act === "accept");
        await Promise.all([renderRequests(), renderBoard()]);
      }
      if (act === "unfriend") {
        await API.removeFriend(btn.dataset.user);
        await renderBoard();
      }
    } catch (err) {
      friendsMsg(err.message);
      btn.disabled = false;
    }
  });
}

// 用遊戲內的對話框確認離開（瀏覽器的 confirm 在部分嵌入環境會被擋掉）
function confirmQuit() {
  if (!state.game || state.game.state === "over") return quitGame();
  openModal(`
    <h2>確定要離開嗎？</h2>
    <p>這一局的進度不會儲存。</p>
    <div class="actions">
      <button class="btn" data-act="close">繼續玩</button>
      <button class="btn btn-primary" data-act="menu">離開</button>
    </div>`);
}

function friendsMsg(text) {
  const el = $("#friends-msg");
  el.textContent = text;
  el.classList.remove("hidden");
  clearTimeout(friendsMsg.t);
  friendsMsg.t = setTimeout(() => el.classList.add("hidden"), 3000);
}

// ---------- 啟動 ----------
(async function init() {
  bindEvents();
  try {
    state.data = await API.gameData();
    const { user } = await API.me();
    if (user) {
      state.user = user;
      await enterLevels();
    } else {
      show("auth");
    }
  } catch (err) {
    show("auth");
    $("#auth-error").textContent = err.message;
  }
})();
