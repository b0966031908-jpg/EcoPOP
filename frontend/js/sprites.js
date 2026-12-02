// 像素美術：泡泡 20×20 格、垃圾圖示 16×16 格（圖示原稿在 pixel-icons.js）
// 先畫成原尺寸小圖並快取，顯示時整數倍放大、關閉平滑，像素才會銳利
const Sprites = (() => {
  const B = 20;   // 泡泡格數，遊戲中顯示 40px（每格 2px）
  const cache = new Map();

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  // 像素圓形泡泡：黑框 + 外圈色 ring（提示模式用分類色，否則灰色）+ 淺色內底
  function bubble(ring) {
    const key = "b" + ring;
    if (cache.has(key)) return cache.get(key);
    const c = makeCanvas(B, B), g = c.getContext("2d");
    const m = (B - 1) / 2, r = B / 2;
    for (let y = 0; y < B; y++) {
      for (let x = 0; x < B; x++) {
        const d = Math.hypot(x - m, y - m);
        if (d > r - 0.2) continue;
        let color;
        if (d > r - 1.2) color = "#1a1c2c";
        else if (d > r - 2.3) color = ring;
        else {
          const t = (x - m + y - m) / B;
          color = t < -0.38 ? "#ffffff" : t > 0.3 ? "#cfd6e6" : "#eef1f7";
        }
        g.fillStyle = color;
        g.fillRect(x, y, 1, 1);
      }
    }
    cache.set(key, c);
    return c;
  }

  // 垃圾圖示：把 16×16 的字元圖轉成小畫布
  function icon(id) {
    const key = "i" + id;
    if (cache.has(key)) return cache.get(key);
    const rows = PixelIcons.icons[id];
    const c = makeCanvas(16, 16), g = c.getContext("2d");
    if (rows) {
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === ".") return;
        g.fillStyle = PixelIcons.palette[ch];
        g.fillRect(x, y, 1, 1);
      }));
    }
    cache.set(key, c);
    return c;
  }

  // 泡泡＋圖示合成 20×20 小圖（圖示置中，跟遊戲裡一樣）
  function composite(item, ring) {
    const key = "c" + item.id + ring;
    if (cache.has(key)) return cache.get(key);
    const c = makeCanvas(B, B), g = c.getContext("2d");
    g.drawImage(bubble(ring), 0, 0);
    g.drawImage(icon(item.id), 2, 2);
    cache.set(key, c);
    return c;
  }

  // 在畫布上畫一顆泡泡（x, y 為圓心，d 為直徑），座標取整數避免像素粗細不一
  function drawBubble(g, x, y, d, item, ring) {
    g.imageSmoothingEnabled = false;
    g.drawImage(composite(item, ring), Math.round(x - d / 2), Math.round(y - d / 2), d, d);
  }

  // 給 <img> 用的圖片（20×20 原尺寸，CSS 用 pixelated 整數倍放大）
  function bubbleImage(item, ring = "#8a93c4") {
    const key = "u" + item.id + ring;
    if (cache.has(key)) return cache.get(key);
    const url = composite(item, ring).toDataURL();
    cache.set(key, url);
    return url;
  }

  return { bubble, icon, drawBubble, bubbleImage };
})();

// 簡單音效（Web Audio 合成，不需音檔）
const Sfx = (() => {
  let ctx = null;
  let enabled = true;
  function beep(freq, dur = 0.08, type = "square", vol = 0.06, slide = 0) {
    if (!enabled) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch (e) { /* 部分瀏覽器不支援就略過 */ }
  }
  return {
    shoot: () => beep(520, 0.07, "square", 0.04, 300),
    stick: () => beep(180, 0.05, "triangle", 0.06),
    pop: (n) => { for (let i = 0; i < Math.min(n, 6); i++) setTimeout(() => beep(600 + i * 120, 0.06), i * 45); },
    wrong: () => beep(140, 0.18, "sawtooth", 0.04, -60),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.14), i * 120)),
    lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.2, "triangle"), i * 160)),
    toggle() { enabled = !enabled; return enabled; },
    get enabled() { return enabled; },
  };
})();
