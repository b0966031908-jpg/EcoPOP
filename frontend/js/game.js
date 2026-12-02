// ===== EcoPop 遊戲核心：Canvas 泡泡龍，「同分類」相連 3 個以上消除 =====
class EcoPopGame {
  static W = 400;
  static H = 600;
  static R = 20;
  static D = 40;
  static RH = 40 * Math.sqrt(3) / 2;  // 六角排列的列高
  static COLS = 10;
  static LOSE_ROW = 14;               // 泡泡進到這一列就失敗
  static SPEED = 900;

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} data   後端 /api/game/data 的資料
   * @param {object} level  關卡設定
   * @param {object} hooks  { onHud(state), onToast(text), onEnd(result) }
   */
  constructor(canvas, data, level, hooks) {
    this.canvas = canvas;
    // 依螢幕密度提高畫布解析度，圖示才會清楚（邏輯座標仍是 400×600）
    this.k = Math.min(3, Math.max(2, Math.ceil((window.devicePixelRatio || 1) * 1.1)));
    canvas.width = EcoPopGame.W * this.k;
    canvas.height = EcoPopGame.H * this.k;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
    this.level = level;
    this.hooks = hooks;
    this.cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
    this.pool = {};
    for (const cid of level.categories) {
      this.pool[cid] = data.items.filter((i) => i.category === cid && i.difficulty <= level.maxDifficulty);
    }

    const C = EcoPopGame;
    this.sx = C.W / 2;
    this.sy = C.H - 42;
    this.angle = Math.PI / 2;
    this.parity = 0;
    this.grid = [];
    this.score = 0;
    this.shots = 0;
    this.dropTimer = 0;     // 天花板下降計時（秒）
    this.paused = false;    // 開啟對話框時暫停計時與操作
    this.maxCombo = 0;
    this.mistakes = 0;
    this.stats = Object.fromEntries(Object.keys(this.cats).map((k) => [k, { shot: 0, popped: 0, dropped: 0, mistakes: 0 }]));
    this.confusions = [];
    this.effects = [];
    this.particles = [];
    this.falling = [];
    this.moving = null;
    this.state = "ready";
    this.startTime = performance.now();
    this.shake = 0;
    this.guideLen = level.no <= 5 ? 900 : 280;

    this.buildBoard();
    this.current = this.randomItem();
    this.next = this.randomItem();
    this.bindInput();
    this.emitHud();
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  // ---------- 盤面 ----------
  shifted(r) { return (r + this.parity) % 2 === 1; }
  colsIn(r) { return this.shifted(r) ? EcoPopGame.COLS - 1 : EcoPopGame.COLS; }
  cellPos(r, c) {
    const { R, D, RH } = EcoPopGame;
    return { x: R + c * D + (this.shifted(r) ? R : 0), y: R + r * RH };
  }
  get(r, c) { return this.grid[r] ? this.grid[r][c] || null : null; }
  ensureRow(r) { while (this.grid.length <= r) this.grid.push(new Array(EcoPopGame.COLS).fill(null)); }

  neighbors(r, c) {
    const out = [[r, c - 1], [r, c + 1]];
    const d = this.shifted(r) ? [0, 1] : [-1, 0];
    for (const dr of [-1, 1]) for (const dc of d) out.push([r + dr, c + dc]);
    return out.filter(([rr, cc]) => rr >= 0 && cc >= 0 && cc < this.colsIn(rr));
  }

  pickItem(cid) {
    const list = this.pool[cid];
    return list[Math.floor(Math.random() * list.length)];
  }

  // 產生一列：有一定機率沿用旁邊的分類，讓盤面有可以消除的群組
  makeRow(r, cats) {
    const row = new Array(EcoPopGame.COLS).fill(null);
    const stick = this.level.no <= 2 ? 0.35 : 0.22;  // 越後面的關卡，同類越分散
    for (let c = 0; c < this.colsIn(r); c++) {
      let cid;
      const left = row[c - 1];
      const vert = (this.grid[r - 1] || [])[c] || (this.grid[r + 1] || [])[c];
      if (left && Math.random() < stick) cid = left.category;
      else if (vert && Math.random() < stick * 0.7) cid = vert.category;
      else cid = cats[Math.floor(Math.random() * cats.length)];
      row[c] = this.pickItem(cid);
    }
    return row;
  }

  buildBoard() {
    this.grid = [];
    for (let r = 0; r < this.level.rows; r++) {
      this.ensureRow(r);
      this.grid[r] = this.makeRow(r, this.level.categories);
    }
  }

  occupied() {
    const out = [];
    this.grid.forEach((row, r) => row.forEach((it, c) => { if (it) out.push([r, c, it]); }));
    return out;
  }

  presentCategories() {
    const set = new Set(this.occupied().map(([, , it]) => it.category));
    return this.level.categories.filter((c) => set.has(c));
  }

  randomItem() {
    const cats = this.presentCategories();
    const list = cats.length ? cats : this.level.categories;
    return this.pickItem(list[Math.floor(Math.random() * list.length)]);
  }

  // ---------- 輸入 ----------
  bindInput() {
    const cv = this.canvas;
    this.onMove = (e) => { this.aimAt(this.toLocal(e)); };
    this.onDown = (e) => { cv.setPointerCapture?.(e.pointerId); this.aimAt(this.toLocal(e)); };
    this.onUp = (e) => {
      const p = this.toLocal(e);
      if (Math.hypot(p.x - 56, p.y - (this.sy + 8)) < 28) return this.swap();
      this.aimAt(p);
      this.shoot();
    };
    this.onKey = (e) => {
      if (this.state === "over") return;
      if (this.paused) return;
      if (e.code === "Space") { e.preventDefault(); this.swap(); }
      else if (e.code === "ArrowLeft") { this.angle = Math.min(Math.PI - 0.12, this.angle + 0.04); }
      else if (e.code === "ArrowRight") { this.angle = Math.max(0.12, this.angle - 0.04); }
      else if (e.code === "ArrowUp" || e.code === "Enter") { e.preventDefault(); this.shoot(); }
    };
    cv.addEventListener("pointermove", this.onMove);
    cv.addEventListener("pointerdown", this.onDown);
    cv.addEventListener("pointerup", this.onUp);
    window.addEventListener("keydown", this.onKey);
  }

  // 螢幕座標 → 遊戲座標（扣掉畫布外框）
  toLocal(e) {
    const cv = this.canvas, rect = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left - cv.clientLeft) / cv.clientWidth) * EcoPopGame.W,
      y: ((e.clientY - rect.top - cv.clientTop) / cv.clientHeight) * EcoPopGame.H,
    };
  }

  aimAt(p) {
    const a = Math.atan2(this.sy - p.y, p.x - this.sx);
    this.angle = Math.max(0.12, Math.min(Math.PI - 0.12, a < 0 ? (p.x < this.sx ? Math.PI - 0.12 : 0.12) : a));
  }

  swap() {
    if (this.state !== "ready" || this.paused) return;
    [this.current, this.next] = [this.next, this.current];
    Sfx.stick();
    this.emitHud();
  }

  shoot() {
    if (this.state !== "ready" || this.paused || !this.current) return;
    const { SPEED } = EcoPopGame;
    this.moving = {
      x: this.sx, y: this.sy, item: this.current,
      vx: Math.cos(this.angle) * SPEED, vy: -Math.sin(this.angle) * SPEED,
    };
    this.stats[this.current.category].shot++;
    this.shots++;
    this.current = this.next;
    this.next = this.randomItem();
    this.state = "moving";
    Sfx.shoot();
    for (let i = 0; i < 6; i++) this.spark(this.sx, this.sy - 20, "#ffd23f");
    this.emitHud();
  }

  // ---------- 物理與吸附 ----------
  hitsBubble(x, y, radius) {
    const { RH, R } = EcoPopGame;
    const r0 = Math.round((y - R) / RH);
    for (let r = Math.max(0, r0 - 1); r <= r0 + 1; r++) {
      if (!this.grid[r]) continue;
      for (let c = 0; c < this.colsIn(r); c++) {
        if (!this.grid[r][c]) continue;
        const p = this.cellPos(r, c);
        if (Math.hypot(p.x - x, p.y - y) < radius) return true;
      }
    }
    return false;
  }

  updateMoving(dt) {
    const m = this.moving;
    const { W, R, D } = EcoPopGame;
    const steps = Math.ceil((EcoPopGame.SPEED * dt) / 4);
    for (let i = 0; i < steps; i++) {
      m.x += (m.vx * dt) / steps;
      m.y += (m.vy * dt) / steps;
      if (m.x < R) { m.x = R; m.vx = -m.vx; }
      if (m.x > W - R) { m.x = W - R; m.vx = -m.vx; }
      if (m.y <= R || this.hitsBubble(m.x, m.y, D - 6)) {
        this.moving = null;
        this.place(m);
        return;
      }
    }
  }

  snapCell(x, y) {
    const { RH, R } = EcoPopGame;
    const r0 = Math.max(0, Math.round((y - R) / RH));
    let best = null;
    for (let r = Math.max(0, r0 - 1); r <= r0 + 1; r++) {
      for (let c = 0; c < this.colsIn(r); c++) {
        if (this.get(r, c)) continue;
        const attached = r === 0 || this.neighbors(r, c).some(([rr, cc]) => this.get(rr, cc));
        if (!attached) continue;
        const p = this.cellPos(r, c);
        const d = Math.hypot(p.x - x, p.y - y);
        if (!best || d < best.d) best = { r, c, d };
      }
    }
    return best || { r: r0, c: Math.max(0, Math.min(this.colsIn(r0) - 1, Math.round((x - R) / EcoPopGame.D))) };
  }

  cluster(r, c, test) {
    const seen = new Set([`${r},${c}`]);
    const stack = [[r, c]];
    const out = [];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      out.push([cr, cc]);
      for (const [nr, nc] of this.neighbors(cr, cc)) {
        const key = `${nr},${nc}`;
        const it = this.get(nr, nc);
        if (!seen.has(key) && it && test(it)) { seen.add(key); stack.push([nr, nc]); }
      }
    }
    return out;
  }

  place(m) {
    const { r, c } = this.snapCell(m.x, m.y);
    this.ensureRow(r);
    this.grid[r][c] = m.item;
    const cat = m.item.category;
    const group = this.cluster(r, c, (it) => it.category === cat);
    let removed = 0;

    if (group.length >= 3) {
      // 消除同分類群組
      let cx = 0, cy = 0;
      for (const [gr, gc] of group) {
        const it = this.grid[gr][gc];
        const p = this.cellPos(gr, gc);
        cx += p.x; cy += p.y;
        this.effects.push({ type: "pop", x: p.x, y: p.y, item: it, t: 0 });
        for (let i = 0; i < 5; i++) this.spark(p.x, p.y, this.cats[it.category].color);
        this.stats[it.category].popped++;
        this.grid[gr][gc] = null;
      }
      const n = group.length;
      this.score += n * 10 + Math.max(0, n - 3) * 15;
      this.effects.push({ type: "text", x: cx / n, y: cy / n, text: `${this.cats[cat].name} +${n}`, color: this.cats[cat].color, t: 0 });
      Sfx.pop(n);
      removed = n + this.dropFloating();
      if (removed >= 5) this.shake = 0.25;
    } else {
      Sfx.stick();
      // 判斷是否「分類錯誤」：碰到的鄰居都不是同一類（只在背景記錄，給任務與結算正確率用，不顯示提示）
      const near = this.neighbors(r, c).map(([nr, nc]) => this.get(nr, nc)).filter(Boolean);
      if (near.length && !near.some((it) => it.category === cat)) {
        const counts = {};
        near.forEach((it) => { counts[it.category] = (counts[it.category] || 0) + 1; });
        const nearCat = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
        this.mistakes++;
        this.stats[cat].mistakes++;
        this.confusions.push({ item: m.item.id, near: nearCat });
      }
    }
    this.maxCombo = Math.max(this.maxCombo, removed);

    this.trimRows();
    this.checkEnd();
    this.emitHud();
  }

  dropFloating() {
    const anchored = new Set();
    for (let c = 0; c < this.colsIn(0); c++) {
      if (this.get(0, c)) this.cluster(0, c, () => true).forEach(([r, cc]) => anchored.add(`${r},${cc}`));
    }
    let dropped = 0;
    this.occupied().forEach(([r, c, it]) => {
      if (anchored.has(`${r},${c}`)) return;
      const p = this.cellPos(r, c);
      this.falling.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 80, item: it });
      this.stats[it.category].dropped++;
      this.grid[r][c] = null;
      dropped++;
    });
    if (dropped) {
      this.score += dropped * 20;
      this.effects.push({ type: "text", x: EcoPopGame.W / 2, y: 300, text: `掉落 ×${dropped}  +${dropped * 20}`, color: "#ffd23f", t: 0 });
    }
    return dropped;
  }

  pushRow() {
    this.parity ^= 1;
    const cats = this.presentCategories();
    this.grid.unshift(new Array(EcoPopGame.COLS).fill(null));
    this.grid[0] = this.makeRow(0, cats.length ? cats : this.level.categories);
    this.shake = 0.2;
    this.hooks.onToast?.("天花板下降了！");
  }

  trimRows() {
    while (this.grid.length && this.grid[this.grid.length - 1].every((x) => !x)) this.grid.pop();
  }

  // ---------- 勝負 ----------
  checkEnd() {
    const left = this.occupied();
    if (left.length === 0) return this.finish(true);
    if (left.some(([r]) => r >= EcoPopGame.LOSE_ROW)) return this.finish(false, "泡泡碰到底線了");
    if (this.level.shotLimit && this.shots >= this.level.shotLimit) return this.finish(false, "子彈用完了");
    // 下一顆分類若已不在盤面上，就換成盤面上有的
    const present = this.presentCategories();
    if (!present.includes(this.current.category)) this.current = this.randomItem();
    if (!present.includes(this.next.category)) this.next = this.randomItem();
    this.state = "ready";
  }

  finish(win, reason = "") {
    this.state = "over";
    if (win) {
      this.score += 300;
      if (this.level.shotLimit) this.score += Math.max(0, this.level.shotLimit - this.shots) * 20;
      Sfx.win();
    } else {
      Sfx.lose();
    }
    const result = {
      level: this.level.no,
      score: this.score,
      win,
      reason,
      shots: this.shots,
      maxCombo: this.maxCombo,
      durationSec: Math.round((performance.now() - this.startTime) / 1000),
      stats: this.stats,
      confusions: this.confusions,
      mistakes: this.mistakes,
    };
    this.emitHud();
    setTimeout(() => this.hooks.onEnd?.(result), 1100);
  }

  // ---------- 任務進度（只供畫面顯示，星數以後端計算為準）----------
  taskProgress() {
    const t = this.level.task;
    const s = this.stats;
    const dropped = Object.values(s).reduce((a, b) => a + b.dropped, 0);
    switch (t.type) {
      case "clear_category": {
        const v = s[t.category].popped + s[t.category].dropped;
        return { text: `${t.text}（${Math.min(v, t.count)}/${t.count}）`, done: v >= t.count };
      }
      case "combo": return { text: `${t.text}（最高 ${this.maxCombo}）`, done: this.maxCombo >= t.count };
      case "win_within": return { text: `${t.text}（已用 ${this.shots}）`, done: this.shots <= t.count, fail: this.shots > t.count };
      case "drop": return { text: `${t.text}（${Math.min(dropped, t.count)}/${t.count}）`, done: dropped >= t.count };
      case "mistakes_max": return { text: `${t.text}（目前 ${this.mistakes}）`, done: this.mistakes <= t.count, fail: this.mistakes > t.count };
      default: return { text: t.text, done: false };
    }
  }

  emitHud() {
    this.hooks.onHud?.({
      score: this.score,
      shots: this.shots,
      shotsLeft: this.level.shotLimit ? this.level.shotLimit - this.shots : null,
      task: this.taskProgress(),
      current: this.state === "over" ? null : this.current,
      next: this.state === "over" ? null : this.next,
      hint: this.level.hint,
    });
  }

  // ---------- 特效 ----------
  spark(x, y, color) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
    this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.3, color });
  }

  update(dt, realDt) {
    if (this.state === "moving" && this.moving) this.updateMoving(dt);
    // 每隔 dropSeconds 秒，天花板往下推一排
    if (this.level.dropSeconds && this.state !== "over" && !this.paused) {
      this.dropTimer += realDt;
      if (this.dropTimer >= this.level.dropSeconds) {
        this.dropTimer = 0;
        this.pushRow();
        if (this.state === "ready") { this.trimRows(); this.checkEnd(); }
        this.emitHud();
      }
    }
    this.effects.forEach((e) => (e.t += dt));
    this.effects = this.effects.filter((e) => e.t < (e.type === "pop" ? 0.25 : 0.9));
    this.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; });
    this.particles = this.particles.filter((p) => p.life > 0);
    this.falling.forEach((f) => { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 1400 * dt; });
    this.falling = this.falling.filter((f) => f.y < EcoPopGame.H + 40);
    this.shake = Math.max(0, this.shake - dt);
  }

  // ---------- 繪圖 ----------
  drawBubble(x, y, item, scale = 1, alpha = 1) {
    const g = this.ctx;
    const ring = this.level.hint ? this.cats[item.category].color : "#8a93c4";
    g.globalAlpha = alpha;
    Sprites.drawBubble(g, x, y, EcoPopGame.D * scale, item, ring);
    g.globalAlpha = 1;
  }

  guidePoints() {
    const { W, R, D } = EcoPopGame;
    let x = this.sx, y = this.sy;
    let vx = Math.cos(this.angle), vy = -Math.sin(this.angle);
    const pts = [];
    for (let d = 0; d < this.guideLen; d += 6) {
      x += vx * 6; y += vy * 6;
      if (x < R) { x = R; vx = -vx; }
      if (x > W - R) { x = W - R; vx = -vx; }
      if (y <= R || this.hitsBubble(x, y, D - 6)) break;
      if (d % 18 === 0) pts.push([x, y]);
    }
    return pts;
  }

  draw() {
    const g = this.ctx, { W, H, R, RH, LOSE_ROW } = EcoPopGame;
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.save();
    if (this.shake > 0) g.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);

    // 背景
    g.fillStyle = "#0e1130";
    g.fillRect(-10, -10, W + 20, H + 20);
    g.fillStyle = "#151a42";
    for (let y = 0; y < H; y += 20) for (let x = (y / 20) % 2 ? 10 : 0; x < W; x += 20) g.fillRect(x, y, 2, 2);

    // 底線
    const lineY = Math.round(R + LOSE_ROW * RH - R);
    g.fillStyle = "#ff6b6b";
    for (let x = 0; x < W; x += 16) g.fillRect(x, lineY, 8, 3);

    // 盤面
    this.grid.forEach((row, r) => row.forEach((it, c) => {
      if (!it) return;
      const p = this.cellPos(r, c);
      this.drawBubble(p.x, p.y, it);
    }));

    // 消除與掉落動畫
    for (const e of this.effects) {
      if (e.type === "pop") this.drawBubble(e.x, e.y, e.item, 1 + e.t * 2, 1 - e.t / 0.25);
    }
    for (const f of this.falling) this.drawBubble(f.x, f.y, f.item, 0.9, 0.9);
    for (const p of this.particles) {
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x), Math.round(p.y), 4, 4);
    }

    // 瞄準線
    if (this.state === "ready") {
      g.fillStyle = "rgba(255,255,255,.55)";
      for (const [x, y] of this.guidePoints()) g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    }

    // 發射器
    const bx = this.sx, by = this.sy;
    g.save();
    g.translate(bx, by);
    g.rotate(-this.angle + Math.PI / 2);
    g.fillStyle = "#0b0d1f"; g.fillRect(-9, -50, 18, 50);
    g.fillStyle = "#6fd35b"; g.fillRect(-6, -47, 12, 44);
    g.fillStyle = "#a7f08f"; g.fillRect(-6, -47, 4, 44);
    g.restore();
    g.fillStyle = "#0b0d1f"; g.fillRect(bx - 34, by + 14, 68, 26);
    g.fillStyle = "#353d78"; g.fillRect(bx - 31, by + 17, 62, 20);
    if (this.current && this.state !== "over") this.drawBubble(bx, by, this.current);
    if (this.moving) this.drawBubble(this.moving.x, this.moving.y, this.moving.item);

    // 下一顆
    if (this.next && this.state !== "over") {
      g.fillStyle = "#9aa3d0";
      g.font = '10px "Press Start 2P", monospace';
      g.textAlign = "center";
      g.fillText("NEXT", 56, by - 22);
      this.drawBubble(56, by + 8, this.next, 0.8);
    }

    // 天花板倒數：剩餘秒數 + 進度條，最後 5 秒變紅閃爍
    if (this.level.dropSeconds) {
      const left = Math.max(0, this.level.dropSeconds - this.dropTimer);
      const urgent = left <= 5;
      const color = urgent ? "#ff6b6b" : "#ffd23f";
      const cx = W - 56;
      g.textAlign = "center";
      g.fillStyle = "#9aa3d0";
      g.font = '10px "Press Start 2P", monospace';
      g.fillText("DROP", cx, by - 22);
      if (!urgent || Math.floor(left * 4) % 2 === 0) {
        g.fillStyle = color;
        g.font = '16px "Press Start 2P", monospace';
        g.fillText(String(Math.ceil(left)), cx, by + 4);
      }
      g.fillStyle = "#0b0d1f"; g.fillRect(cx - 32, by + 14, 64, 10);
      g.fillStyle = "#353d78"; g.fillRect(cx - 30, by + 16, 60, 6);
      g.fillStyle = color; g.fillRect(cx - 30, by + 16, Math.round(60 * (left / this.level.dropSeconds)), 6);
    }

    // 飄字
    g.textAlign = "center";
    for (const e of this.effects) {
      if (e.type !== "text") continue;
      g.globalAlpha = Math.max(0, 1 - e.t / 0.9);
      g.font = '16px "DotGothic16", sans-serif';
      g.fillStyle = "#0b0d1f";
      g.fillText(e.text, e.x + 2, e.y - e.t * 40 + 2);
      g.fillStyle = e.color;
      g.fillText(e.text, e.x, e.y - e.t * 40);
      g.globalAlpha = 1;
    }
    g.restore();
  }

  loop(t) {
    const raw = Math.max(0, (t - this.last) / 1000);
    this.last = t;
    this.update(Math.min(0.033, raw), Math.min(0.25, raw));
    this.draw();
    if (!this.destroyed) this.raf = requestAnimationFrame((tt) => this.loop(tt));
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    const cv = this.canvas;
    cv.removeEventListener("pointermove", this.onMove);
    cv.removeEventListener("pointerdown", this.onDown);
    cv.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("keydown", this.onKey);
  }
}
