import { PUZZLES, PUZZLES_EN } from "./puzzles.js";
import { judge, hostLine, closeLine } from "./judge.js";

let lang = "zh";
let dataset = PUZZLES;
const STRINGS = {
  zh: {
    toggle: "EN", kicker: (r) => `深夜食堂 · 第 ${r} 碗汤`, title: "海龟汤",
    sub: "汤面已经端上桌。真相沉在汤底，你只能用「是 / 不是 / 无关」的问题把它捞出来。",
    asked: (n) => `已问 ${n} 个问题`, placeholder: "向主持人提问……比如：她是怕电梯吗？",
    ask: "问", hint: "添一勺提示", reveal: "揭晓汤底", next: "换一碗汤",
    host: "主持人", you: "你",
    welcome: "汤来了。慢慢问，我只回答是、不是、无关。",
    solved: (n, truth) => `🎉 捞到汤底了！你用了 ${n} 个问题。真相是：${truth}`,
    banner: "汤底捞到了",
    noHints: "提示已经添完了。要不揭晓汤底看看？",
    revealed: (truth) => `汤底揭晓：${truth}`,
    footer: "主持人现在是规则引擎，问法太刁钻它会装死。下一步换 AI 主持人。",
    entryTitle: "海龟汤", entryKicker: "深夜食堂 · Midnight Diner",
    entrySub: "一个奇怪的故事，一碗藏着真相的汤。你只能问「是 / 不是 / 无关」，把汤底捞出来。",
    start: "推门进店", entryRules: "提问 · 猜真相 · 添提示 · 揭晓汤底",
  },
  en: {
    toggle: "中文", kicker: (r) => `Midnight Diner · Bowl No. ${r}`, title: "Turtle Soup",
    sub: "The story is on the table; the truth is at the bottom of the bowl. Fish it out with yes / no / irrelevant questions.",
    asked: (n) => `${n} questions asked`, placeholder: "Ask the host… e.g. Is she afraid of elevators?",
    ask: "Ask", hint: "Add a hint", reveal: "Reveal the truth", next: "Next bowl",
    host: "Host", you: "You",
    welcome: "Your soup is here. Ask away — I only answer yes, no, or irrelevant.",
    solved: (n, truth) => `🎉 You found the bottom of the bowl in ${n} questions! The truth: ${truth}`,
    banner: "Truth found",
    noHints: "No hints left. Want to reveal the truth?",
    revealed: (truth) => `The truth: ${truth}`,
    footer: "The host is a rule engine for now; an AI host is next.",
    entryTitle: "Turtle Soup", entryKicker: "Midnight Diner · 深夜食堂",
    entrySub: "A strange story, a bowl with the truth at the bottom. Ask only yes / no / irrelevant questions to fish it out.",
    start: "Step inside", entryRules: "Ask · Guess the truth · Hints · Reveal",
  },
};
const t = () => STRINGS[lang];
let index = Math.floor(Math.random() * dataset.length);
let puzzle = dataset[index];
let asked = 0;
let hintsUsed = 0;
let finished = false;
let round = 1;
let discovered = new Set();
let typeTimer = null;

const logEl = document.getElementById("log");
const countEl = document.getElementById("count");
const surfaceEl = document.getElementById("surface");
const progressEl = document.getElementById("progress-bar");

function bubble(text, who) {
  const el = document.createElement("div");
  el.className = `bubble ${who}`;
  const label = document.createElement("span");
  label.className = "who";
  label.textContent = who === "host" ? t().host : t().you;
  el.append(label, document.createTextNode(text));
  logEl.append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function typeSurface(text) {
  clearInterval(typeTimer);
  surfaceEl.textContent = "";
  let i = 0;
  typeTimer = setInterval(() => {
    i += 1;
    surfaceEl.textContent = text.slice(0, i);
    if (i >= text.length) clearInterval(typeTimer);
  }, 34);
}

function updateProgress() {
  // A rough "how close are you" gauge: questions asked + hints taken.
  const total = puzzle.concepts ? puzzle.concepts.length : 0;
  const pct = finished ? 100 : total ? (discovered.size / total) * 100 : 0;
  progressEl.style.width = `${pct}%`;
}


function celebrate() {
  document.querySelector(".bowl-card").classList.add("solved");
  const banner = document.createElement("div");
  banner.className = "solved-banner";
  banner.textContent = t().banner;
  document.body.append(banner);
  setTimeout(() => banner.remove(), 2700);
  const colors = ["#e8a94c", "#ffd98a", "#7fb069", "#f3ead6", "#e07a5f"];
  for (let i = 0; i < 90; i += 1) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${1.8 + Math.random() * 1.8}s`;
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 4600);
  }
}

function start(nextIndex) {
  index = nextIndex;
  puzzle = dataset[index];
  asked = 0;
  hintsUsed = 0;
  finished = false;
  discovered = new Set();
  countEl.textContent = t().asked(0);
  document.getElementById("kicker").textContent = t().kicker(round);
  document.getElementById("title").textContent = puzzle.title;
  document.getElementById("difficulty").textContent = puzzle.difficulty;
  document.querySelector(".bowl-card").classList.remove("solved");
  typeSurface(puzzle.surface);
  logEl.replaceChildren();
  bubble(t().welcome, "host");
  updateProgress();
}

document.getElementById("ask-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = document.getElementById("question");
  const question = input.value.trim();
  if (!question || finished) return;
  input.value = "";
  bubble(question, "me");
  asked += 1;
  countEl.textContent = t().asked(asked);
  let verdict, matched, line = "";
  try {
    const response = await fetch("/api/judge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        puzzleId: puzzle.id, lang, question,
        discovered: [...discovered],
      }),
    });
    if (!response.ok) throw new Error("judge api");
    ({ verdict, matched, line } = await response.json());
  } catch {
    ({ verdict, matched } = judge(puzzle, question, discovered));
  }
  matched.forEach((label) => discovered.add(label));
  if (verdict === "solved") {
    finished = true;
    celebrate();
    bubble(t().solved(asked, puzzle.truth), "host");
  } else if (verdict === "close") {
    bubble(line || closeLine(matched[0], lang), "host");
  } else {
    bubble(line || hostLine(verdict, lang), "host");
  }
  updateProgress();
});

document.getElementById("hint").addEventListener("click", () => {
  if (finished) return;
  if (hintsUsed < puzzle.hints.length) {
    bubble(`💡 ${puzzle.hints[hintsUsed]}`, "host");
    hintsUsed += 1;
  } else {
    bubble(t().noHints, "host");
  }
  updateProgress();
});

document.getElementById("reveal").addEventListener("click", () => {
  if (finished) return;
  finished = true;
  bubble(t().revealed(puzzle.truth), "host");
  updateProgress();
});

document.getElementById("next").addEventListener("click", () => {
  round += 1;
  start((index + 1) % dataset.length);
});

function applyStrings() {
  document.getElementById("lang").textContent = t().toggle;
  document.getElementById("game-title").textContent = t().title;
  document.getElementById("sub").textContent = t().sub;
  document.getElementById("footer").textContent = t().footer;
  document.getElementById("question").placeholder = t().placeholder;
  document.querySelector("#ask-form button").textContent = t().ask;
  document.getElementById("hint").textContent = t().hint;
  document.getElementById("reveal").textContent = t().reveal;
  document.getElementById("next").textContent = t().next;
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  document.getElementById("entry-title").textContent = t().entryTitle;
  document.getElementById("entry-kicker").textContent = t().entryKicker;
  document.getElementById("entry-sub").textContent = t().entrySub;
  document.getElementById("start").textContent = t().start;
  document.getElementById("entry-rules").textContent = t().entryRules;
}

document.getElementById("lang").addEventListener("click", () => {
  lang = lang === "zh" ? "en" : "zh";
  dataset = lang === "en" ? PUZZLES_EN : PUZZLES;
  applyStrings();
  start(index % dataset.length);
});

document.getElementById("start").addEventListener("click", () => {
  document.getElementById("entry").classList.add("leaving");
  setTimeout(() => {
    document.getElementById("entry").hidden = true;
    document.getElementById("game").hidden = false;
    document.getElementById("question").focus();
  }, 550);
});

applyStrings();
start(index);
