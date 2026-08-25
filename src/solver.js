export const TILE_STATES = ["absent", "present", "correct"];

const INITIALS = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

const MEDIALS = [
  "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ",
  "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
];

const FINALS = [
  "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ",
  "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ",
  "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

const SPLIT_JAMO = {
  "ㄲ": ["ㄱ", "ㄱ"],
  "ㄸ": ["ㄷ", "ㄷ"],
  "ㅃ": ["ㅂ", "ㅂ"],
  "ㅆ": ["ㅅ", "ㅅ"],
  "ㅉ": ["ㅈ", "ㅈ"],
  "ㄳ": ["ㄱ", "ㅅ"],
  "ㄵ": ["ㄴ", "ㅈ"],
  "ㄶ": ["ㄴ", "ㅎ"],
  "ㄺ": ["ㄹ", "ㄱ"],
  "ㄻ": ["ㄹ", "ㅁ"],
  "ㄼ": ["ㄹ", "ㅂ"],
  "ㄽ": ["ㄹ", "ㅅ"],
  "ㄾ": ["ㄹ", "ㅌ"],
  "ㄿ": ["ㄹ", "ㅍ"],
  "ㅀ": ["ㄹ", "ㅎ"],
  "ㅄ": ["ㅂ", "ㅅ"],
  "ㅐ": ["ㅏ", "ㅣ"],
  "ㅒ": ["ㅑ", "ㅣ"],
  "ㅔ": ["ㅓ", "ㅣ"],
  "ㅖ": ["ㅕ", "ㅣ"],
  "ㅘ": ["ㅗ", "ㅏ"],
  "ㅙ": ["ㅗ", "ㅏ", "ㅣ"],
  "ㅚ": ["ㅗ", "ㅣ"],
  "ㅝ": ["ㅜ", "ㅓ"],
  "ㅞ": ["ㅜ", "ㅓ", "ㅣ"],
  "ㅟ": ["ㅜ", "ㅣ"],
  "ㅢ": ["ㅡ", "ㅣ"],
};

function splitJamo(jamo) {
  return SPLIT_JAMO[jamo] ?? [jamo];
}

export function decomposeHangul(value) {
  const result = [];

  for (const character of value.normalize("NFC").replace(/\s/g, "")) {
    const code = character.codePointAt(0);

    if (code >= 0xac00 && code <= 0xd7a3) {
      const syllableIndex = code - 0xac00;
      const initialIndex = Math.floor(syllableIndex / 588);
      const medialIndex = Math.floor((syllableIndex % 588) / 28);
      const finalIndex = syllableIndex % 28;

      result.push(...splitJamo(INITIALS[initialIndex]));
      result.push(...splitJamo(MEDIALS[medialIndex]));
      if (FINALS[finalIndex]) result.push(...splitJamo(FINALS[finalIndex]));
      continue;
    }

    if (/^[ㄱ-ㅎㅏ-ㅣ]$/.test(character)) {
      result.push(...splitJamo(character));
    }
  }

  return result;
}

export function scoreGuess(answer, guess) {
  if (answer.length !== guess.length) {
    throw new Error("정답과 추측의 자모 수가 같아야 합니다.");
  }

  const result = Array(guess.length).fill("absent");
  const remaining = new Map();

  answer.forEach((jamo, index) => {
    if (jamo === guess[index]) {
      result[index] = "correct";
    } else {
      remaining.set(jamo, (remaining.get(jamo) ?? 0) + 1);
    }
  });

  guess.forEach((jamo, index) => {
    if (result[index] === "correct") return;
    const count = remaining.get(jamo) ?? 0;
    if (count > 0) {
      result[index] = "present";
      remaining.set(jamo, count - 1);
    }
  });

  return result;
}

export function matchesRows(candidate, rows) {
  return rows.every((row) => {
    const expected = scoreGuess(candidate.jamo, row.jamo);
    return expected.every((state, index) => state === row.states[index]);
  });
}

export function filterCandidates(candidates, rows) {
  return candidates.filter((candidate) => matchesRows(candidate, rows));
}
