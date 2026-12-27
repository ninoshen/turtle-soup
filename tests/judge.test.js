import { test } from "node:test";
import assert from "node:assert/strict";
import { PUZZLES } from "../web/puzzles.js";
import { judge } from "../web/judge.js";

const elevator = PUZZLES.find((p) => p.id === "elevator");
const bar = PUZZLES.find((p) => p.id === "bar");

test("yes fact matches", () => {
  assert.equal(judge(elevator, "和她的身高有关吗？").verdict, "yes");
});

test("no fact matches", () => {
  assert.equal(judge(elevator, "她是为了锻炼吗？").verdict, "no");
});

test("solution keyword solves", () => {
  assert.equal(judge(elevator, "她个子太矮按不到按钮？").verdict, "solved");
  assert.equal(judge(bar, "他是不是在打嗝？").verdict, "solved");
});

test("unmatched question is unknown, not a wrong answer", () => {
  assert.equal(judge(elevator, "她喜欢什么颜色？").verdict, "unknown");
});

test("every puzzle is solvable by its own truth keywords", () => {
  for (const puzzle of PUZZLES) {
    assert.ok(puzzle.solution.length > 0, puzzle.id);
    assert.ok(puzzle.hints.length >= 2, puzzle.id);
    assert.equal(judge(puzzle, puzzle.solution[0]).verdict, "solved", puzzle.id);
  }
});

test("paraphrased truth still solves via concept groups", () => {
  // No exact solution keyword, but two core concepts: height + umbrella.
  assert.equal(
    judge(elevator, "她身高不够，下雨天靠伞帮忙对不对").verdict,
    "solved",
  );
});

test("one concept is close, not silence", () => {
  assert.equal(judge(elevator, "我猜是不是和她的身高有很大的关系呢").verdict, "close");
});

test("surface words alone do not count as close", () => {
  const bar = PUZZLES[1];
  assert.notEqual(
    judge(bar, "酒保为了制止他喝水用枪指他然后他谢谢").verdict,
    "close",
  );
});

test("cumulative discovery solves without one full recitation", () => {
  const found = new Set(["她的身体条件", "电梯按钮"]);
  assert.equal(judge(elevator, "下雨天她带了伞对吗", found).verdict, "solved");
});

test("close names the matched concept label", () => {
  const r = judge(elevator, "我猜是不是和她的身高有很大的关系呢");
  assert.equal(r.verdict, "close");
  assert.deepEqual(r.matched, ["她的身体条件"]);
});
