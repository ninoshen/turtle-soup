import test from "node:test";
import assert from "node:assert/strict";
import { buildJudgePrompt, parseJudgeReply } from "../server.mjs";
import { PUZZLES } from "../web/puzzles.js";

const elevator = PUZZLES[0];

test("prompt carries truth, concepts, and the no-leak rule", () => {
  const prompt = buildJudgePrompt(elevator, "她怕电梯吗", [], "zh");
  assert.match(prompt, /按不到 15 楼的按钮/);
  assert.match(prompt, /never reveal/);
  assert.match(prompt, /JSON only/);
});

test("parse accepts contract JSON and filters unknown labels", () => {
  const r = parseJudgeReply(
    'sure! {"verdict":"close","matched":["她的身体条件","编造的"],"line":"摸到边了"}',
    elevator,
  );
  assert.equal(r.verdict, "close");
  assert.deepEqual(r.matched, ["她的身体条件"]);
});

test("parse rejects off-contract replies", () => {
  assert.equal(parseJudgeReply("yes definitely", elevator), null);
  assert.equal(parseJudgeReply('{"verdict":"maybe"}', elevator), null);
});
