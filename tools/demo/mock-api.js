// ===== 試玩版：不連後端，在瀏覽器裡模擬 Flask API =====
// 規則與 backend/game_data.py 相同；資料存在這台瀏覽器的 localStorage
(() => {
  const DATA = window.ECOPOP_DATA;  // build_demo.py 會把 items.json、levels.json 塞進來
  const KEY = "ecopop_demo_v1";
  let memory = null;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return memory; }
  }
  function save(db) {
    memory = db;
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 無法儲存時只留在記憶體 */ }
  }
  function db() {
    const d = load() || memory || { users: {}, current: null, progress: {} };
    // 第一次開啟：自動建立試玩帳號，直接進選單
    if (!Object.keys(d.users).length) {
      d.users.guest = { id: "guest", username: "guest", displayName: "試玩玩家", password: "" };
      d.current = "guest";
    }
    return d;
  }
  const uid = () => Math.random().toString(16).slice(2) + Date.now().toString(16);
  const fail = (message, status = 400) => { const e = new Error(message); e.status = status; throw e; };
  const pub = (u) => ({ id: u.id, username: u.username, displayName: u.displayName });
  const CATS = Object.fromEntries(DATA.categories.map((c) => [c.id, c]));
  const ITEMS = Object.fromEntries(DATA.items.map((i) => [i.id, i]));
  const LEVELS = Object.fromEntries(DATA.levels.map((l) => [l.no, l]));

  function currentUser(d) {
    const u = d.current && d.users[d.current];
    if (!u) fail("請先登入", 401);
    return u;
  }

  function progressOf(d, userId) {
    const levels = d.progress[userId] || {};
    let unlocked = 1;
    while (unlocked < DATA.levels.length && levels[unlocked]?.cleared) unlocked++;
    const totalStars = Object.values(levels).reduce((a, l) => a + l.stars, 0);
    return { levels, unlocked, totalStars };
  }

  function taskDone(level, r) {
    if (!r.win) return false;
    const t = level.task, s = r.stats;
    const sum = (k) => Object.values(s).reduce((a, x) => a + (x[k] || 0), 0);
    switch (t.type) {
      case "clear_category": return (s[t.category]?.popped || 0) + (s[t.category]?.dropped || 0) >= t.count;
      case "combo": return r.maxCombo >= t.count;
      case "win_within": return r.shots <= t.count;
      case "drop": return sum("dropped") >= t.count;
      case "mistakes_max": return sum("mistakes") <= t.count;
      default: return false;
    }
  }

  const delay = (v) => new Promise((res) => setTimeout(() => res(v), 120));
  const run = (fn) => { try { return delay({ ok: true, ...fn() }); } catch (e) { return Promise.reject(e); } };

  Object.assign(window.API, {
    me: () => run(() => { const d = db(); save(d); return { user: d.current ? pub(d.users[d.current]) : null }; }),
    login: (username, password) => run(() => {
      const d = db(), u = d.users[(username || "").toLowerCase()];
      if (!u || u.password !== password) fail("帳號或密碼錯誤", 401);
      d.current = u.username; save(d); return { user: pub(u) };
    }),
    register: (username, password, displayName) => run(() => {
      const d = db(), name = (username || "").trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(name)) fail("帳號需為 3～20 個英文字母、數字或底線");
      if ((password || "").length < 6) fail("密碼至少 6 個字元");
      if (d.users[name]) fail("這個帳號已經有人使用");
      d.users[name] = { id: uid(), username: name, displayName: displayName || name, password };
      d.current = name; save(d); return { user: pub(d.users[name]) };
    }),
    logout: () => run(() => { const d = db(); d.current = null; save(d); return {}; }),

    gameData: () => run(() => ({ categories: DATA.categories, items: DATA.items, levels: DATA.levels, source: DATA.source })),
    progress: () => run(() => {
      const d = db(), u = currentUser(d), p = progressOf(d, u.id);
      return { ...p, levels: Object.values(p.levels) };
    }),
    submitResult: (r) => run(() => {
      const d = db(), u = currentUser(d), level = LEVELS[r.level];
      if (!level) fail("關卡不存在");
      if (r.level > progressOf(d, u.id).unlocked) fail("這一關還沒解鎖", 403);
      const done = taskDone(level, r);
      const stars = r.win ? (r.score >= level.starScores[0]) + (r.score >= level.starScores[1]) + done : 0;
      const mine = (d.progress[u.id] = d.progress[u.id] || {});
      const old = mine[r.level] || { level: r.level, bestScore: 0, stars: 0, taskDone: false, cleared: false, plays: 0 };
      const newRecord = r.win && r.score > old.bestScore;
      mine[r.level] = {
        level: r.level,
        bestScore: Math.max(old.bestScore, r.win ? r.score : 0),
        stars: Math.max(old.stars, stars),
        taskDone: old.taskDone || done,
        cleared: old.cleared || r.win,
        plays: old.plays + 1,
      };
      const sessionId = uid();
      save(d);
      const p = progressOf(d, u.id);
      return { sessionId, stars, taskDone: done, newRecord, unlocked: p.unlocked, totalStars: p.totalStars };
    }),

    friends: () => run(() => {
      const d = db(), u = currentUser(d), p = progressOf(d, u.id);
      const cleared = Object.values(p.levels).filter((l) => l.cleared).length;
      return { friends: [{ ...pub(u), totalStars: p.totalStars, cleared, isMe: true, rank: 1 }] };
    }),
    searchUsers: () => run(() => fail("試玩版沒有連線伺服器，好友功能請用完整版")),
    sendRequest: () => run(() => fail("試玩版沒有連線伺服器，好友功能請用完整版")),
    requests: () => run(() => ({ requests: [] })),
    respond: () => run(() => fail("試玩版不支援好友")),
    removeFriend: () => run(() => fail("試玩版不支援好友")),
  });

  // 試玩版工具列：解鎖全部關卡、重置進度
  window.EcoPopDemo = {
    unlockAll() {
      const d = db(), u = currentUser(d), mine = (d.progress[u.id] = d.progress[u.id] || {});
      DATA.levels.forEach((l) => {
        mine[l.no] = mine[l.no] || { level: l.no, bestScore: 0, stars: 0, taskDone: false, cleared: false, plays: 0 };
        if (l.no < DATA.levels.length) mine[l.no].cleared = true;
      });
      save(d);
    },
    reset() {
      try { localStorage.removeItem(KEY); Object.keys(localStorage).filter((k) => k.startsWith("ecopop_tutorial_")).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* 略過 */ }
      memory = null;
    },
  };
})();
