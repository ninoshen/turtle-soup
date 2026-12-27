// Turtle Soup server: static files + /api/judge.
//
// With LLM_API_KEY set, the host is an LLM (any OpenAI-compatible
// chat-completions endpoint) judging against the hidden truth under the
// contract in JUDGE_RULES.md. Without a key it falls back to the rule
// engine, so the game always runs.
//
//   LLM_API_KEY=... LLM_MODEL=gpt-4o-mini node server.mjs
//   LLM_BASE_URL=https://api.openai.com/v1 (default)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { PUZZLES, PUZZLES_EN } from "./web/puzzles.js";
import { judge } from "./web/judge.js";

const PORT = process.env.PORT || 8000;
const API_KEY = process.env.LLM_API_KEY || "";
const MODEL = process.env.LLM_MODEL || "gpt-4o-mini";
const BASE_URL = (process.env.LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const VERDICTS = ["solved", "close", "yes", "no", "irrelevant", "unknown"];

export function buildJudgePrompt(puzzle, question, discovered, lang) {
  const concepts = puzzle.concepts.map((c) => c.label).join(" / ");
  return [
    "You are the host of a lateral-thinking puzzle game （海龟汤 / Turtle Soup).",
    `Surface story: ${puzzle.surface}`,
    `Hidden truth (never reveal it unless verdict is solved): ${puzzle.truth}`,
    `Core concepts of the truth: ${concepts}`,
    `Concepts the player has already discovered: ${discovered.join(", ") || "none"}`,
    `Player message: ${question}`,
    "",
    "Judge under these rules, in priority order:",
    "1. solved — the player stated the truth in substance (any phrasing), or has now discovered every core concept.",
    "2. close — a guess that gets exactly one core concept right; name that concept's label in matched.",
    "3. yes / no / irrelevant — answer their question against the hidden truth. Words from the surface story alone are not discoveries.",
    "4. unknown — the message cannot be answered yes/no and is not a guess at the truth.",
    `Reply language for "line": ${lang === "en" ? "English" : "Chinese"}.`,
    '"line" is one short, warm host sentence. For yes/no/irrelevant keep it to the verdict plus at most a few words. Never leak undiscovered parts of the truth.',
    'Respond with JSON only: {"verdict":"solved|close|yes|no|irrelevant|unknown","matched":["concept labels newly discovered"],"line":"..."}',
  ].join("\n");
}

export function parseJudgeReply(text, puzzle) {
  const match = String(text).match(/\{[\s\S]*\}/);
  if (!match) return null;
  let data;
  try {
    data = JSON.parse(match[0]);
  } catch {
    return null;
  }
  if (!VERDICTS.includes(data.verdict)) return null;
  const labels = new Set(puzzle.concepts.map((c) => c.label));
  const matched = Array.isArray(data.matched)
    ? data.matched.filter((label) => labels.has(label))
    : [];
  return {
    verdict: data.verdict,
    matched,
    line: typeof data.line === "string" ? data.line.slice(0, 300) : "",
    engine: "llm",
  };
}

async function llmJudge(puzzle, question, discovered, lang) {
  const prompt = buildJudgePrompt(puzzle, question, discovered, lang);
  const isGemini = BASE_URL.includes("generativelanguage.googleapis.com");
  const response = isGemini
    ? await fetch(`${BASE_URL}/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      })
    : await fetch(`${BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0.2,
          messages: [{ role: "user", content: prompt }],
        }),
      });
  if (!response.ok) throw new Error(`LLM endpoint ${response.status}`);
  const data = await response.json();
  const text = isGemini
    ? data.candidates?.[0]?.content?.parts?.[0]?.text || ""
    : data.choices?.[0]?.message?.content || "";
  const parsed = parseJudgeReply(text, puzzle);
  if (!parsed) throw new Error("LLM reply did not match the judge contract");
  return parsed;
}

async function handleJudge(req, res) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 8192) throw new Error("body too large");
  }
  const { puzzleId, lang = "zh", question = "", discovered = [] } = JSON.parse(body);
  const dataset = lang === "en" ? PUZZLES_EN : PUZZLES;
  const puzzle = dataset.find((p) => p.id === puzzleId);
  if (!puzzle || !String(question).trim()) {
    res.writeHead(400, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "unknown puzzle or empty question" }));
  }
  const found = Array.isArray(discovered) ? discovered.filter((d) => typeof d === "string") : [];
  let result;
  if (API_KEY) {
    try {
      result = await llmJudge(puzzle, String(question).slice(0, 500), found, lang);
    } catch (error) {
      console.error("LLM judge failed, falling back to rules:", error.message);
    }
  }
  if (!result) {
    result = { ...judge(puzzle, String(question), new Set(found)), line: "", engine: "rules" };
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(result));
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/judge" && req.method === "POST") {
      return await handleJudge(req, res);
    }
    if (url.pathname === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, engine: API_KEY ? "llm" : "rules", model: API_KEY ? MODEL : null }));
    }
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = normalize(join("web", path));
    if (!file.startsWith("web")) throw new Error("bad path");
    const content = await readFile(file);
    const headers = { "Content-Type": MIME[extname(file)] || "application/octet-stream" };
    if (path.startsWith("/images/")) headers["Cache-Control"] = "public, max-age=604800";
    res.writeHead(200, headers);
    res.end(content);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("not found");
  }
});

if (import.meta.url === `file://${process.argv[1]}`) {
  server.listen(PORT, () => {
    console.log(`Turtle Soup at http://localhost:${PORT} (host: ${API_KEY ? `LLM ${MODEL}` : "rule engine — set LLM_API_KEY for the AI host"})`);
  });
}
