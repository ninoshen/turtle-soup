import { PUZZLES, PUZZLES_EN } from "./puzzles.js";
import { judge, hostLine, closeLine } from "./judge.js";

let lang = "zh";
let dataset = PUZZLES;

const STRINGS = {
  zh: {
    toggle: "EN", brand: "深夜食堂",
    entryKicker: "MIDNIGHT DINER · 情境猜谜", entryTitle: "海龟汤",
    entrySub: "一个奇怪的故事，一碗藏着真相的汤。你只能问「是 / 不是 / 无关」，把汤底捞出来。",
    menuLabel: "今晚的菜单", menuCount: (n) => `${n} 碗`, random: "随便来一碗",
    entryRules: "提问 · 猜真相 · 添提示 · 揭晓汤底",
    back: "← 菜单", kicker: (i, n) => `第 ${i} 碗 · 共 ${n} 碗`,
    asked: (n) => `已问 ${n} 个问题`,
    placeholder: "向主持人提问，或直接说出你的猜测…",
    ask: "问", hint: "添一勺提示", reveal: "揭晓汤底", revealConfirm: "确定揭晓？",
    next: "换一碗", host: "主持人", you: "你",
    welcome: "汤面在上面。慢慢问，我只回答是、不是、无关。猜到了就直接说出来。",
    progress: (a, b) => (b ? `汤底线索 ${a} / ${b}` : ""),
    stamps: { yes: "是", no: "不是", irrelevant: "无关", close: "接近了", solved: "汤底捞到了", unknown: "换个问法", hint: "提示" },
    chips: ["和人物本身有关吗？", "和身体状况有关吗？", "和某样物品有关吗？", "和时间或地点有关吗？"],
    noHints: "提示已经添完了。要么再想想，要么揭晓汤底。",
    solvedKicker: "汤底捞到了", revealedKicker: "汤底揭晓",
    stats: (q, h) => `用了 ${q} 个问题 · ${h} 勺提示`,
    resultNext: "下一碗", resultMenu: "回菜单", share: "复制战绩", copied: "已复制",
    shareText: (title, q, h) => `我在《深夜海龟汤》捞到了「${title}」的汤底，用了 ${q} 个问题、${h} 勺提示。你来试试？`,
    footer: "深夜食堂 · 每晚营业 · 主持人只回答是、不是、无关",
    solvedMark: "已捞到",
  },
  en: {
    toggle: "中文", brand: "Midnight Diner",
    entryKicker: "MIDNIGHT DINER · LATERAL THINKING", entryTitle: "Turtle Soup",
    entrySub: "A strange story, a bowl with the truth at the bottom. Ask only yes / no / irrelevant questions to fish it out.",
    menuLabel: "Tonight's menu", menuCount: (n) => `${n} bowls`, random: "Surprise me",
    entryRules: "Ask · Guess · Hints · Reveal",
    back: "← Menu", kicker: (i, n) => `Bowl ${i} of ${n}`,
    asked: (n) => `${n} questions asked`,
    placeholder: "Ask the host, or say your guess out loud…",
    ask: "Ask", hint: "Add a hint", reveal: "Reveal", revealConfirm: "Reveal it?",
    next: "Next bowl", host: "Host", you: "You",
    welcome: "The story is above. Ask away — I only answer yes, no, or irrelevant. When you know, say it plainly.",
    progress: (a, b) => (b ? `Clues found ${a} / ${b}` : ""),
    stamps: { yes: "YES", no: "NO", irrelevant: "IRRELEVANT", close: "CLOSE", solved: "TRUTH FOUND", unknown: "REPHRASE", hint: "HINT" },
    chips: ["Is it about the person?", "Is it about their body?", "Is it about an object?", "Is it about time or place?"],
    noHints: "No hints left. Keep thinking, or reveal the truth.",
    solvedKicker: "Truth found", revealedKicker: "The truth",
    stats: (q, h) => `${q} questions · ${h} hints`,
    resultNext: "Next bowl", resultMenu: "Menu", share: "Copy result", copied: "Copied",
    shareText: (title, q, h) => `I found the truth in "${title}" at Midnight Turtle Soup in ${q} questions and ${h} hints. Your turn?`,
    footer: "Midnight Diner · Open every night · The host only answers yes, no, irrelevant",
    solvedMark: "Solved",
  },
};
const t = () => STRINGS[lang];
const $ = (id) => document.getElementById(id);

// Scene illustrations depict only the surface story, never the hidden truth.
const SCENE_ALT = {
  zh: {
    elevator: "雨夜里，女人站在电梯与楼梯之间",
    bar: "深夜酒吧里，男人面前放着一杯水",
    monopoly: "棋盘上，一辆小车棋子停在小酒店前",
    alarm: "凌晨的卧室里，床头闹钟亮着微光",
    letters: "桌上堆着一封封空白的信封",
    milk: "清晨的院子里，老太太往小碗里倒牛奶",
    library: "旧图书馆里，女孩抱着一本书",
    bus: "夜里的公交车上，男人望向车头",
    credits: "空荡的影院里，银幕上滚着片尾字幕",
    umbrellas: "晴天街道上，女人带着两把一模一样的伞",
  },
  en: {
    elevator: "On a rainy night, a woman stands between an elevator and a staircase",
    bar: "In a late-night bar, a glass of water sits before a man",
    monopoly: "On a board game, a small car token stops before a miniature hotel",
    alarm: "In a dark bedroom, an alarm clock glows by the bed",
    letters: "A stack of blank envelopes on a desk",
    milk: "In a quiet yard at dawn, an old woman pours milk into a small bowl",
    library: "In an old library, a girl holds a book",
    bus: "On a night bus, a man looks toward the front",
    credits: "In an empty cinema, end credits roll on the screen",
    umbrellas: "On a sunny street, a woman carries two identical umbrellas",
  },
};
const sceneSrc = (p) => `/images/${p.id}.webp`;
const sceneAlt = (p) => SCENE_ALT[lang][p.id] || p.title;

let index = 0;
let puzzle = dataset[0];
let asked = 0;
let hintsUsed = 0;
let finished = false;
let discovered = new Set();
let revealArmed = false;
let solvedIds = new Set();
try { solvedIds = new Set(JSON.parse(localStorage.getItem("turtle-solved") || "[]")); } catch { /* private mode */ }

function saveSolved() {
  try { localStorage.setItem("turtle-solved", JSON.stringify([...solvedIds])); } catch { /* ignore */ }
}

function renderMenu() {
  const menu = $("menu");
  menu.replaceChildren();
  dataset.forEach((p, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "menu-item";
    btn.setAttribute("role", "listitem");
    const img = document.createElement("img");
    img.className = "menu-img";
    img.src = sceneSrc(p);
    img.alt = sceneAlt(p);
    img.loading = "lazy";
    img.width = 640;
    img.height = 360;
    const row = document.createElement("span");
    row.className = "menu-row";
    const num = document.createElement("span");
    num.className = "menu-num";
    num.textContent = String(i + 1).padStart(2, "0");
    const name = document.createElement("span");
    name.className = "menu-name";
    name.textContent = p.title;
    const diff = document.createElement("span");
    diff.className = "menu-diff";
    diff.textContent = solvedIds.has(p.id) ? t().solvedMark : p.difficulty;
    if (solvedIds.has(p.id)) diff.classList.add("done");
    row.append(num, name, diff);
    btn.append(img, row);
    btn.addEventListener("click", () => openGame(i));
    menu.append(btn);
  });
  $("menu-count").textContent = t().menuCount(dataset.length);
}

function bubble(text, who, stamp) {
  const el = document.createElement("div");
  el.className = `bubble ${who}`;
  const head = document.createElement("div");
  head.className = "bubble-head";
  const label = document.createElement("span");
  label.className = "who";
  label.textContent = who === "host" ? t().host : t().you;
  head.append(label);
  if (stamp) {
    const s = document.createElement("span");
    s.className = `stamp stamp-${stamp}`;
    s.textContent = t().stamps[stamp] || stamp;
    head.append(s);
  }
  const body = document.createElement("p");
  body.textContent = text;
  el.append(head, body);
  $("log").append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return el;
}

function typingBubble() {
  const el = document.createElement("div");
  el.className = "bubble host typing";
  el.innerHTML = '<span class="dot-pulse"></span><span class="dot-pulse"></span><span class="dot-pulse"></span>';
  $("log").append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return el;
}

function updateProgress() {
  const total = puzzle.concepts ? puzzle.concepts.length : 0;
  const found = finished ? total : Math.min(discovered.size, total);
  $("progress-bar").style.width = total ? `${(found / total) * 100}%` : "0%";
  $("progress-label").textContent = t().progress(found, total);
}

function celebrate() {
  $("bowl-card").classList.add("solved");
  const colors = ["#d9a441", "#f0d48a", "#8fb996", "#f3ead6", "#c96f4a"];
  for (let i = 0; i < 70; i += 1) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    piece.style.animationDelay = `${Math.random() * 0.45}s`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 4200);
  }
}

function showResult(solvedIt) {
  $("result").hidden = false;
  $("result-kicker").textContent = solvedIt ? t().solvedKicker : t().revealedKicker;
  $("result-truth").textContent = puzzle.truth;
  $("result-stats").textContent = t().stats(asked, hintsUsed);
  $("result").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function start(i) {
  index = i;
  puzzle = dataset[index];
  asked = 0; hintsUsed = 0; finished = false; revealArmed = false;
  discovered = new Set();
  $("count").textContent = t().asked(0);
  $("kicker").textContent = t().kicker(index + 1, dataset.length);
  $("title").textContent = puzzle.title;
  $("difficulty").textContent = puzzle.difficulty;
  const scene = $("scene-img");
  scene.src = sceneSrc(puzzle);
  scene.alt = sceneAlt(puzzle);
  $("surface").textContent = puzzle.surface;
  $("bowl-card").classList.remove("solved");
  $("result").hidden = true;
  $("reveal").textContent = t().reveal;
  $("log").replaceChildren();
  bubble(t().welcome, "host");
  renderChips();
  updateProgress();
}

function renderChips() {
  const wrap = $("chips");
  wrap.replaceChildren();
  t().chips.forEach((text) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip-btn";
    chip.textContent = text;
    chip.addEventListener("click", () => ask(text));
    wrap.append(chip);
  });
}

// Two pages, one file: home (#/) and story (#/soup/<id>).
// Hash routing keeps back/forward and shareable story links working
// on a static host with no server rewrites.
let currentView = "home";

function showView(view) {
  currentView = view;
  document.body.dataset.view = view;
  $("entry").hidden = view !== "home";
  $("game").hidden = view !== "story";
  window.scrollTo({ top: 0 });
}

function openGame(i) {
  const id = dataset[i].id;
  if (location.hash !== `#/soup/${id}`) {
    location.hash = `#/soup/${id}`; // hashchange renders the story page
  } else {
    showView("story");
    start(i);
  }
}

function openMenu() {
  if (location.hash && location.hash !== "#/") {
    location.hash = "#/";
  } else {
    showView("home");
    renderMenu();
  }
}

function route() {
  const match = location.hash.match(/^#\/soup\/([\w-]+)$/);
  if (match) {
    const i = dataset.findIndex((p) => p.id === match[1]);
    if (i >= 0) {
      showView("story");
      start(i);
      return;
    }
  }
  showView("home");
  renderMenu();
}

window.addEventListener("hashchange", route);

async function ask(question) {
  if (!question || finished) return;
  bubble(question, "me");
  asked += 1;
  $("count").textContent = t().asked(asked);
  const typing = typingBubble();
  let verdict, matched, line = "";
  try {
    const response = await fetch("/api/judge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ puzzleId: puzzle.id, lang, question, discovered: [...discovered] }),
    });
    if (!response.ok) throw new Error("judge api");
    ({ verdict, matched, line } = await response.json());
  } catch {
    await new Promise((r) => setTimeout(r, 450));
    ({ verdict, matched } = judge(puzzle, question, discovered));
  }
  typing.remove();
  (matched || []).forEach((label) => discovered.add(label));
  if (verdict === "solved") {
    finished = true;
    solvedIds.add(puzzle.id);
    saveSolved();
    celebrate();
    bubble(line || t().solvedKicker, "host", "solved");
    showResult(true);
  } else if (verdict === "close") {
    bubble(line || closeLine(matched[0], lang), "host", "close");
  } else {
    bubble(line || hostLine(verdict, lang), "host", verdict);
  }
  updateProgress();
}

$("ask-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("question");
  const question = input.value.trim();
  input.value = "";
  ask(question);
});

$("hint").addEventListener("click", () => {
  if (finished) return;
  if (hintsUsed < puzzle.hints.length) {
    bubble(puzzle.hints[hintsUsed], "host", "hint");
    hintsUsed += 1;
  } else {
    bubble(t().noHints, "host");
  }
});

$("reveal").addEventListener("click", () => {
  if (finished) return;
  if (!revealArmed) {
    revealArmed = true;
    $("reveal").textContent = t().revealConfirm;
    setTimeout(() => { revealArmed = false; $("reveal").textContent = t().reveal; }, 3500);
    return;
  }
  finished = true;
  showResult(false);
  updateProgress();
});

$("next").addEventListener("click", () => openGame((index + 1) % dataset.length));
$("result-next").addEventListener("click", () => openGame((index + 1) % dataset.length));
$("result-menu").addEventListener("click", openMenu);
$("back").addEventListener("click", openMenu);
$("random").addEventListener("click", () => openGame(Math.floor(Math.random() * dataset.length)));
$("result-share").addEventListener("click", async () => {
  const text = t().shareText(puzzle.title, asked, hintsUsed);
  try {
    await navigator.clipboard.writeText(text);
    $("result-share").textContent = t().copied;
    setTimeout(() => { $("result-share").textContent = t().share; }, 2000);
  } catch { /* clipboard unavailable */ }
});

function applyStrings() {
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  $("lang").textContent = t().toggle;
  $("brand").textContent = t().brand;
  $("entry-kicker").textContent = t().entryKicker;
  $("entry-title").textContent = t().entryTitle;
  $("entry-sub").textContent = t().entrySub;
  $("menu-label").textContent = t().menuLabel;
  $("random").textContent = t().random;
  $("entry-rules").textContent = t().entryRules;
  $("back").textContent = t().back;
  $("question").placeholder = t().placeholder;
  $("ask-btn").textContent = t().ask;
  $("hint").textContent = t().hint;
  $("reveal").textContent = t().reveal;
  $("next").textContent = t().next;
  $("result-next").textContent = t().resultNext;
  $("result-menu").textContent = t().resultMenu;
  $("result-share").textContent = t().share;
  $("footer").textContent = t().footer;
  renderMenu();
}

$("lang").addEventListener("click", () => {
  const inGame = currentView === "story";
  lang = lang === "zh" ? "en" : "zh";
  dataset = lang === "en" ? PUZZLES_EN : PUZZLES;
  applyStrings();
  if (inGame) start(index % dataset.length);
});

applyStrings();
route();
