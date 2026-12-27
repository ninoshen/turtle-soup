// The host. Pure logic, no DOM, so it can be unit-tested in Node and
// swapped for an LLM judge later without touching the UI.
// The full contract lives in JUDGE_RULES.md. Priority order:
//   solved > close > yes/no/irrelevant > unknown
//
// judge(puzzle, question, discovered) ->
//   { verdict: "solved", matched: [labels] }
//   { verdict: "close", matched: [label] }
//   { verdict: "yes" | "no" | "irrelevant", matched: [labels] }
//   { verdict: "unknown", matched: [] }
// `discovered` is the Set of concept labels found in earlier turns;
// finding the last one solves the puzzle cumulatively.
export function judge(puzzle, question, discovered = new Set()) {
  const q = question.toLowerCase().trim();
  if (!q) return { verdict: "unknown", matched: [] };

  const matched = (puzzle.concepts || [])
    .filter((concept) =>
      concept.keywords.some((keyword) => q.includes(keyword.toLowerCase())),
    )
    .map((concept) => concept.label);

  const allDiscovered =
    puzzle.concepts &&
    puzzle.concepts.every(
      (concept) => discovered.has(concept.label) || matched.includes(concept.label),
    );

  // 1. solved
  if (
    puzzle.solution.some((keyword) => q.includes(keyword.toLowerCase())) ||
    matched.length >= 2 ||
    allDiscovered
  ) {
    return { verdict: "solved", matched };
  }

  // 2. close: a guess-like statement naming exactly one core concept.
  // Surface-story words are never concepts, so they cannot trigger this.
  if (matched.length === 1 && q.length >= 14) {
    return { verdict: "close", matched };
  }

  // 3. yes / no / irrelevant: longest fact-keyword match wins.
  let best = null;
  let bestLength = 0;
  for (const fact of puzzle.facts) {
    for (const keyword of fact.keywords) {
      if (q.includes(keyword.toLowerCase()) && keyword.length > bestLength) {
        best = fact;
        bestLength = keyword.length;
      }
    }
  }
  if (best) return { verdict: best.answer, matched };

  // 4. unknown
  return { verdict: "unknown", matched };
}

export const HOST_LINES = {
  yes: ["是。", "对，就是这个方向。", "是的，继续问。"],
  no: ["不是。", "不对，换个方向想想。", "不是哦。"],
  irrelevant: ["无关。", "这个不重要。"],
  unknown: [
    "这个问题我没法用是或不是回答，换个问法试试？比如问问人物、原因、身体、物品。",
    "嗯……问得再具体一点？比如问问人物、原因、身体、物品。",
  ],
};

export const HOST_LINES_EN = {
  yes: ["Yes.", "Yes — keep going that way."],
  no: ["No.", "No, try another direction."],
  irrelevant: ["Irrelevant.", "That does not matter."],
  unknown: [
    "I cannot answer that with yes or no. Try asking about the person, the reason, the body, or an object.",
  ],
};

export function hostLine(verdict, lang = "zh", seed = Math.random()) {
  const table = lang === "en" ? HOST_LINES_EN : HOST_LINES;
  const lines = table[verdict] || table.unknown;
  return lines[Math.floor(seed * lines.length) % lines.length];
}

export function closeLine(label, lang = "zh") {
  return lang === "en"
    ? `You are onto something — "${label}" is the right direction. Say the whole idea out loud?`
    : `摸到边了——「${label}」这个方向是对的。还差一点，把想法说完整试试？`;
}
