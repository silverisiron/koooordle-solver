import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createEntries,
  importWords,
  parseWords,
} from "./import-words.js";

const existing = [
  {
    word: "미관말직",
    jamo: ["ㅁ", "ㅣ", "ㄱ", "ㅗ", "ㅏ", "ㄴ", "ㅁ", "ㅏ", "ㄹ", "ㅈ", "ㅣ", "ㄱ"],
  },
];

test("띄어쓰기, 탭, 줄바꿈을 각각 새로운 단어로 인식한다", () => {
  assert.deepEqual(
    parseWords("한국경제\n국민경제\t 경제성장   국제정세"),
    ["한국경제", "국민경제", "경제성장", "국제정세"],
  );
});

test("12자모 단어를 word와 jamo 항목으로 변환한다", () => {
  assert.deepEqual(createEntries(["한국경제"]), [
    {
      word: "한국경제",
      jamo: ["ㅎ", "ㅏ", "ㄴ", "ㄱ", "ㅜ", "ㄱ", "ㄱ", "ㅕ", "ㅇ", "ㅈ", "ㅓ", "ㅣ"],
    },
  ]);
});

test("입력 안의 중복 단어를 거부한다", () => {
  assert.throws(
    () => createEntries(["한국경제", "한국경제"]),
    /입력에 중복 단어가 있습니다: 한국경제/,
  );
});

test("기존 JSON과 중복되는 단어를 거부한다", () => {
  assert.throws(
    () => createEntries(["미관말직"], existing),
    /이미 JSON에 등록된 단어입니다: 미관말직/,
  );
});

test("12자모가 아닌 단어를 실제 자모 수와 함께 거부한다", () => {
  assert.throws(
    () => createEntries(["가나다"]),
    /가나다\(6자모\)/,
  );
});

test("검증 실패 시 기존 JSON 파일을 변경하지 않는다", async () => {
  const directory = await mkdtemp(join(tmpdir(), "koooordle-import-"));
  const inputPath = join(directory, "words.txt");
  const outputPath = join(directory, "words.json");
  const originalJson = `${JSON.stringify(existing, null, 2)}\n`;

  await writeFile(inputPath, "한국경제\n가나다", "utf8");
  await writeFile(outputPath, originalJson, "utf8");

  await assert.rejects(
    importWords({ inputPath, outputPath }),
    /12자모가 아닌 단어가 있습니다/,
  );
  assert.equal(await readFile(outputPath, "utf8"), originalJson);
});

test("모든 검증을 통과하면 기존 JSON 뒤에 추가한다", async () => {
  const directory = await mkdtemp(join(tmpdir(), "koooordle-import-"));
  const inputPath = join(directory, "words.txt");
  const outputPath = join(directory, "words.json");

  await writeFile(inputPath, "한국경제\n국민경제", "utf8");
  await writeFile(outputPath, JSON.stringify(existing), "utf8");

  const result = await importWords({ inputPath, outputPath });
  const saved = JSON.parse(await readFile(outputPath, "utf8"));

  assert.equal(result.added, 2);
  assert.deepEqual(saved.map(({ word }) => word), [
    "미관말직",
    "한국경제",
    "국민경제",
  ]);
});
