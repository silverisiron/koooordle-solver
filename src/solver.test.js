import test from "node:test";
import assert from "node:assert/strict";
import words from "./data/words.json" with { type: "json" };
import {
  decomposeHangul,
  filterCandidates,
  scoreGuess,
} from "./solver.js";

test("테스트 정답 5개는 모두 12자모다", () => {
  assert.equal(words.length, 5);
  words.forEach(({ word, jamo }) => {
    assert.equal(jamo.length, 12, word);
    assert.deepEqual(decomposeHangul(word), jamo, word);
  });
});

test("복합 모음, 쌍자음, 겹받침을 낱개 자모로 분해한다", () => {
  assert.deepEqual(decomposeHangul("꽤값"), ["ㄱ", "ㄱ", "ㅗ", "ㅏ", "ㅣ", "ㄱ", "ㅏ", "ㅂ", "ㅅ"]);
});

test("작은며느리 결과로 미관말직만 남긴다", () => {
  const answer = words.find(({ word }) => word === "미관말직");
  const guess = decomposeHangul("작은며느리");
  const states = scoreGuess(answer.jamo, guess);

  assert.deepEqual(states, [
    "present", "present", "correct", "absent", "absent", "correct",
    "correct", "absent", "absent", "absent", "present", "present",
  ]);

  assert.deepEqual(
    filterCandidates(words, [{ jamo: guess, states }]).map(({ word }) => word),
    ["미관말직"],
  );
});

test("반복 자모는 정답에 남은 개수만 노란색으로 판정한다", () => {
  assert.deepEqual(
    scoreGuess(["ㄱ", "ㅏ", "ㄴ"], ["ㄱ", "ㄱ", "ㄱ"]),
    ["correct", "absent", "absent"],
  );
});
