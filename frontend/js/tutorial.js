// ===== 新手教學：遊戲目標 → 認識 7 大分類（全部圖示）→ 分類小測驗 → 操作方式 =====
// 第一次進入遊戲會自動開啟，之後可從選單的「新手教學」重看
const Tutorial = (() => {
  const STEPS = ["遊戲目標", "認識分類", "小測驗", "操作方式"];
  let step = 0;
  let catId = null;       // 「認識分類」目前看的分類
  let pickedItem = null;  // 點選查看說明的物品
  let quiz = null;        // { list:[{item, answer}], i }

  const data = () => state.data;
  const catOf = (id) => data().categories.find((c) => c.id === id);
  const img = (item, ring, size = 40) =>
    `<img class="px" src="${Sprites.bubbleImage(item, ring)}" width="${size}" height="${size}" alt="${esc(item.name)}">`;

  // 物品從第幾關開始出現
  function firstLevel(item) {
    const lv = data().levels.find((l) => l.categories.includes(item.category) && l.maxDifficulty >= item.difficulty);
    return lv ? lv.no : null;
  }

  function storageKey() { return `ecopop_tutorial_${state.user?.id || "guest"}`; }
  function seen() { try { return localStorage.getItem(storageKey()) === "1"; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(storageKey(), "1"); } catch (e) { /* 無痕模式等情況略過 */ } }

  function open() {
    step = 0;
    catId = data().categories[0].id;
    pickedItem = null;
    quiz = null;
    markSeen();
    render();
  }

  // 第一次玩（還沒有任何紀錄、也沒看過教學）就自動打開
  function maybeAutoOpen() {
    const noRecord = !Object.keys(state.progress.levels).length;
    if (noRecord && !seen()) open();
  }

  // ---------- 各步驟內容 ----------
  function viewIntro() {
    const food = data().items.filter((i) => i.category === "food").slice(0, 3);
    const paper = data().items.find((i) => i.id === "newspaper");
    return `
      <p>EcoPop 是「垃圾分類版」泡泡龍。每顆泡泡上都有一種垃圾，<b>同一個分類</b>的泡泡相連 3 顆以上就會消除。</p>
      <div class="tut-demo">
        ${food.map((i) => img(i, catOf("food").color)).join("")}
        <span class="tut-arrow">→</span><span class="tut-boom">消除！</span>
      </div>
      <p class="muted center">香蕉皮、蘋果核、飯糰長得不一樣，但都是「廚餘」，所以可以一起消除</p>
      <div class="tut-demo">
        ${img(food[0], catOf("food").color)}${img(food[1], catOf("food").color)}${img(paper, catOf("paper").color)}
        <span class="tut-arrow">→</span><span class="tut-no">不會消除</span>
      </div>
      <p class="muted center">報紙是「紙類」，跟廚餘放在一起就算分錯</p>
      <ul class="intro-list">
        <li>把天花板上的泡泡全部清空就過關</li>
        <li>沒連到天花板的泡泡會跟著掉下來，分數加倍</li>
        <li>遊戲中不會提示對錯，結算時會顯示這場的分類正確率</li>
      </ul>`;
  }

  function viewCategories() {
    const c = catOf(catId);
    const items = data().items.filter((i) => i.category === catId);
    const picked = pickedItem && data().items.find((i) => i.id === pickedItem);
    return `
      <p class="muted">共 7 大分類、${data().items.length} 種垃圾。點分類切換，點圖示看怎麼丟。</p>
      <div class="tut-tabs">
        ${data().categories.map((k) => `
          <button class="chip tut-tab ${k.id === catId ? "active" : ""}" data-tut="cat" data-id="${k.id}">
            <i style="background:${k.color}"></i>${esc(k.name)}</button>`).join("")}
      </div>
      <div class="tut-cat" style="border-color:${c.color}">
        <div class="tut-cat-head"><b style="color:${c.color}">${esc(c.name)}</b><small>${esc(c.bin)}</small></div>
        <p class="tut-rule">${esc(c.rule || "")}</p>
        <div class="item-grid">
          ${items.map((i) => `
            <button class="item-tile ${i.id === pickedItem ? "active" : ""}" data-tut="item" data-id="${i.id}">
              ${img(i, c.color)}
              <span>${esc(i.name)}</span>
              ${i.difficulty === 3 ? `<em class="tag trap">陷阱</em>` : i.difficulty === 2 ? `<em class="tag">易錯</em>` : ""}
            </button>`).join("")}
        </div>
        <div class="tut-tip">${picked
          ? `${img(picked, c.color, 40)}<div><b>${esc(picked.name)} → ${esc(c.name)}</b>
             <small class="muted">（第 ${firstLevel(picked)} 關起出現）</small><br>${esc(picked.tip)}</div>`
          : `<span class="muted">點上面的圖示，看看它為什麼屬於${esc(c.name)}</span>`}
        </div>
      </div>
      <p class="muted small">第 1～6 關泡泡外圈會用分類顏色提示；第 7 關開始外圈都是灰色，要靠圖示自己判斷。</p>`;
  }

  function newQuiz() {
    const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const easy = shuffle(data().items.filter((i) => i.difficulty === 1)).slice(0, 3);
    const hard = shuffle(data().items.filter((i) => i.difficulty >= 2)).slice(0, 3);
    quiz = { list: shuffle([...easy, ...hard]).map((item) => ({ item, answer: null })), i: 0 };
  }

  function viewQuiz() {
    if (!quiz) newQuiz();
    const total = quiz.list.length;
    if (quiz.i >= total) {
      const right = quiz.list.filter((q) => q.answer === q.item.category).length;
      const msg = right === total ? "全對！你已經是分類高手了 🎉" : right >= 4 ? "很不錯！錯的那幾題遊戲裡要特別注意。" : "沒關係，回「認識分類」再看一次，遊戲裡也會提醒你。";
      return `
        <div class="quiz-end">
          <div class="quiz-score">${right} / ${total}</div>
          <p>${msg}</p>
          <div class="quiz-review">
            ${quiz.list.map((q) => `<span class="${q.answer === q.item.category ? "ok" : "bad"}" title="${esc(q.item.name)}">
              ${img(q.item, catOf(q.item.category).color, 40)}</span>`).join("")}
          </div>
          <button class="btn btn-small" data-tut="retry">再測一次</button>
        </div>`;
    }
    const q = quiz.list[quiz.i];
    const done = q.answer !== null;
    const correct = done && q.answer === q.item.category;
    return `
      <p class="muted">第 ${quiz.i + 1} / ${total} 題：這個要丟哪一類？</p>
      <div class="quiz-q">${img(q.item, done ? catOf(q.item.category).color : undefined, 80)}<b>${esc(q.item.name)}</b></div>
      <div class="quiz-options">
        ${data().categories.map((c) => {
          let cls = "";
          if (done && c.id === q.item.category) cls = "right";
          else if (done && c.id === q.answer) cls = "wrong";
          return `<button class="btn btn-small quiz-opt ${cls}" data-tut="answer" data-id="${c.id}" ${done ? "disabled" : ""}>
            <i style="background:${c.color}"></i>${esc(c.name)}</button>`;
        }).join("")}
      </div>
      ${done ? `
        <div class="tut-tip ${correct ? "good" : "bad"}">
          <div><b>${correct ? "答對了！" : `答錯了，正確是「${esc(catOf(q.item.category).name)}」`}</b><br>${esc(q.item.tip)}</div>
        </div>
        <div class="center"><button class="btn btn-small btn-yellow" data-tut="qnext">${quiz.i + 1 < total ? "下一題" : "看結果"}</button></div>` : ""}`;
  }

  function viewControls() {
    return `
      <ul class="ctrl-list">
        <li><span class="ctrl-key">🖱️ 移動</span><span>瞄準（手機：手指按住拖曳）</span></li>
        <li><span class="ctrl-key">👆 點擊</span><span>發射泡泡（手機：放開手指）</span></li>
        <li><span class="ctrl-key">空白鍵</span><span>跟左下角 NEXT 的泡泡交換，也可以直接點 NEXT</span></li>
        <li><span class="ctrl-key">← → ↑</span><span>鍵盤瞄準，↑ 或 Enter 發射</span></li>
        <li><span class="ctrl-key">撞牆</span><span>泡泡碰到左右牆會反彈，可以用來繞過擋路的泡泡</span></li>
        <li><span class="ctrl-key ctrl-drop">DROP 20</span><span>從第 2 關開始，每 20 秒天花板往下推一排，最後 5 秒倒數會變紅</span></li>
        <li><span class="ctrl-key">準備發射</span><span>畫面下方會寫出目前和下一顆泡泡是什麼垃圾，看不清楚圖示時可以對照</span></li>
        <li><span class="ctrl-key ctrl-line">- - -</span><span>泡泡碰到紅色虛線就失敗</span></li>
        <li><span class="ctrl-key ctrl-star">★★★</span><span>前 2 顆看分數，第 3 顆要完成關卡任務</span></li>
      </ul>
      <p class="muted small">準備好了嗎？第 1 關只有廚餘、紙類、一般垃圾三種分類，而且有顏色提示。</p>`;
  }

  // ---------- 外框與事件 ----------
  function render() {
    const views = [viewIntro, viewCategories, viewQuiz, viewControls];
    const last = step === STEPS.length - 1;
    openModal(`
      <div class="tut">
        <div class="tut-steps">
          ${STEPS.map((s, i) => `<button class="tut-step ${i === step ? "active" : ""} ${i < step ? "done" : ""}" data-tut="go" data-id="${i}">
            <b>${i + 1}</b>${s}</button>`).join("")}
        </div>
        <h2>${["歡迎來到 EcoPop！", "認識 7 大分類", "分類小測驗", "操作方式"][step]}</h2>
        <div class="tut-body">${views[step]()}</div>
        <div class="actions">
          ${step === 0 ? `<button class="btn btn-ghost" data-tut="skip">略過教學</button>`
                       : `<button class="btn btn-ghost" data-tut="prev">上一步</button>`}
          ${last ? `<button class="btn" data-tut="skip">回選單</button>
                    <button class="btn btn-primary" data-act="start" data-level="1">開始第 1 關</button>`
                 : `<button class="btn btn-primary" data-tut="next">下一步</button>`}
        </div>
      </div>`);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tut]");
    if (!btn || !btn.closest("#modal")) return;
    const act = btn.dataset.tut, id = btn.dataset.id;
    if (act === "next") step = Math.min(STEPS.length - 1, step + 1);
    if (act === "prev") step = Math.max(0, step - 1);
    if (act === "go") step = Number(id);
    if (act === "skip") return closeModal();
    if (act === "cat") { catId = id; pickedItem = null; }
    if (act === "item") pickedItem = id;
    if (act === "answer") {
      const q = quiz.list[quiz.i];
      q.answer = id;
      if (id === q.item.category) Sfx.pop(3); else Sfx.wrong();
    }
    if (act === "qnext") quiz.i++;
    if (act === "retry") newQuiz();
    render();
  });

  return { open, maybeAutoOpen };
})();
