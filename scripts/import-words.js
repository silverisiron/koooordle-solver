import { readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decomposeHangul } from "../src/solver.js";

const DEFAULT_OUTPUT_PATH = fileURLToPath(
  new URL("../src/data/words.json", import.meta.url),
);

export function parseWords(text) {
  return text.trim() ? text.trim().split(/\s+/u) : [];
}

function findDuplicates(words) {
  const seen = new Set();
  const duplicates = new Set();

  words.forEach((word) => {
    if (seen.has(word)) duplicates.add(word);
    seen.add(word);
  });

  return [...duplicates];
}

export function validateExistingEntries(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError("기존 JSON의 최상위 값은 배열이어야 합니다.");
  }

  const words = entries.map((entry, index) => {
    if (!entry || typeof entry.word !== "string" || !Array.isArray(entry.jamo)) {
      throw new TypeError(`기존 JSON의 ${index + 1}번째 항목 형식이 올바르지 않습니다.`);
    }

    const expectedJamo = decomposeHangul(entry.word);
    if (entry.jamo.length !== 12 || expectedJamo.join("") !== entry.jamo.join("")) {
      throw new Error(`기존 JSON의 자모 데이터가 올바르지 않습니다: ${entry.word}`);
    }

    return entry.word;
  });

  const duplicates = findDuplicates(words);
  if (duplicates.length) {
    throw new Error(`기존 JSON에 중복 단어가 있습니다: ${duplicates.join(", ")}`);
  }
}

export function createEntries(words, existingEntries = []) {
  validateExistingEntries(existingEntries);

  if (!words.length) {
    throw new Error("추가할 단어가 없습니다.");
  }

  const inputDuplicates = findDuplicates(words);
  if (inputDuplicates.length) {
    throw new Error(`입력에 중복 단어가 있습니다: ${inputDuplicates.join(", ")}`);
  }

  const existingWords = new Set(existingEntries.map(({ word }) => word));
  const alreadyExisting = words.filter((word) => existingWords.has(word));
  if (alreadyExisting.length) {
    throw new Error(`이미 JSON에 등록된 단어입니다: ${alreadyExisting.join(", ")}`);
  }

  const entries = words.map((word) => ({
    word,
    jamo: decomposeHangul(word),
  }));

  const invalidEntries = entries.filter(({ jamo }) => jamo.length !== 12);
  if (invalidEntries.length) {
    const details = invalidEntries
      .map(({ word, jamo }) => `${word}(${jamo.length}자모)`)
      .join(", ");
    throw new Error(`12자모가 아닌 단어가 있습니다: ${details}`);
  }

  return entries;
}

async function readStdin() {
  let text = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) text += chunk;
  return text;
}

async function readExistingJson(outputPath) {
  try {
    return JSON.parse(await readFile(outputPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeJsonAtomically(outputPath, data) {
  const temporaryPath = `${outputPath}.tmp-${process.pid}`;
  await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temporaryPath, outputPath);
}

export async function importWords({ inputPath, outputPath = DEFAULT_OUTPUT_PATH }) {
  if (!inputPath) {
    throw new Error(
      "입력 파일 경로가 필요합니다. 사용법: npm run import-words -- words.txt",
    );
  }

  const resolvedOutputPath = resolve(outputPath);
  const text = inputPath === "-"
    ? await readStdin()
    : await readFile(resolve(inputPath), "utf8");
  const existingEntries = await readExistingJson(resolvedOutputPath);
  const newEntries = createEntries(parseWords(text), existingEntries);

  await writeJsonAtomically(resolvedOutputPath, [...existingEntries, ...newEntries]);

  return {
    added: newEntries.length,
    total: existingEntries.length + newEntries.length,
    outputPath: resolvedOutputPath,
  };
}

export async function main(args = process.argv.slice(2)) {
  const [inputPath, outputPath] = args;
  const result = await importWords({ inputPath, outputPath });
  console.log(
    `${result.added}개 단어를 추가했습니다. 총 ${result.total}개 → ${result.outputPath}`,
  );
}

const isDirectRun = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isDirectRun) await main();
