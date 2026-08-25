import "./style.css";
import words from "./data/words.json";
import {
  TILE_STATES,
  decomposeHangul,
  filterCandidates,
  scoreGuess,
} from "./solver.js";

const MAX_ROWS = 6;
const JAMO_COUNT = 12;

const state = {
  rows: [],
  candidates: words,
};

const app = document.querySelector("#app");

app.innerHTML = `
  <header class="site-header">
    <a class="brand" href="/" aria-label="꼬들 도우미 홈">
      <span class="brand-mark" aria-hidden="true">ㄲ</span>
      <span>꼬들 도우미</span>
    </a>
    <button class="button button-secondary" id="reset-button" type="button">
      <span aria-hidden="true">↻</span> 초기화
    </button>
  </header>

  <main class="app-shell">
    <section class="solver-panel" aria-labelledby="solver-title">
      <div class="intro">
        <p class="eyebrow">12자모 단어 찾기</p>
        <h1 id="solver-title">게임에서 본 색을 그대로 입력하세요.</h1>
        <p>추측 단어를 추가한 뒤 각 칸을 눌러 회색, 노란색, 초록색으로 바꾸면 가능한 정답만 남겨드려요.</p>
      </div>

      <form class="guess-form" id="guess-form">
        <label for="guess-input">추측 단어</label>
        <div class="form-row">
          <input
            id="guess-input"
            name="guess"
            type="text"
            autocomplete="off"
            placeholder="예: 작은며느리"
            aria-describedby="form-message"
          />
          <button class="button button-primary" type="submit">추측 추가</button>
        </div>
        <div class="form-meta">
          <p id="form-message">한글을 입력하면 기본 자모 12개로 자동 분해합니다.</p>
          <button class="text-button" id="example-button" type="button">예시 불러오기</button>
        </div>
      </form>

      <div class="legend" aria-label="타일 색상 설명">
        <span><i class="swatch absent"></i>없음</span>
        <span><i class="swatch present"></i>다른 자리</span>
        <span><i class="swatch correct"></i>정확한 자리</span>
      </div>

      <div class="board-wrap">
        <div class="column-numbers" aria-hidden="true">
          ${Array.from({ length: JAMO_COUNT }, (_, index) => `<span>${index + 1}</span>`).join("")}
        </div>
        <div class="board" id="board" aria-label="추측 결과 입력 보드"></div>
      </div>
    </section>

    <aside class="results-panel" aria-labelledby="results-title">
      <div class="results-heading">
        <div>
          <p class="eyebrow">분석 결과</p>
          <h2 id="results-title">가능한 정답 <strong id="candidate-count">5</strong>개</h2>
        </div>
        <span class="result-status" id="result-status">전체 데이터</span>
      </div>
      <div class="candidate-list" id="candidate-list"></div>
      <div class="empty-result" id="empty-result" hidden>
        <span aria-hidden="true">?</span>
        <h3>조건에 맞는 단어가 없어요.</h3>
        <p>입력한 글자와 타일 색상을 다시 확인해 주세요.</p>
      </div>
      <p class="data-note">현재 테스트용 정답 데이터 5개만 사용 중입니다.</p>
    </aside>
  </main>
`;

const board = document.querySelector("#board");
const guessForm = document.querySelector("#guess-form");
const guessInput = document.querySelector("#guess-input");
const formMessage = document.querySelector("#form-message");
const candidateList = document.querySelector("#candidate-list");
const candidateCount = document.querySelector("#candidate-count");
const emptyResult = document.querySelector("#empty-result");
const resultStatus = document.querySelector("#result-status");

function stateLabel(tileState) {
  return {
    absent: "회색: 단어에 없음",
    present: "노란색: 다른 자리에 있음",
    correct: "초록색: 정확한 자리에 있음",
  }[tileState];
}

function renderBoard() {
  board.innerHTML = Array.from({ length: MAX_ROWS }, (_, rowIndex) => {
    const row = state.rows[rowIndex];
    const tiles = Array.from({ length: JAMO_COUNT }, (_, tileIndex) => {
      if (!row) return `<span class="tile tile-empty" aria-hidden="true"></span>`;
      const tileState = row.states[tileIndex];
      return `
        <button
          class="tile ${tileState}"
          type="button"
          data-row="${rowIndex}"
          data-tile="${tileIndex}"
          aria-label="${tileIndex + 1}번째 ${row.jamo[tileIndex]}, ${stateLabel(tileState)}"
          title="클릭해서 색상 변경"
        >${row.jamo[tileIndex]}</button>
      `;
    }).join("");

    return `
      <div class="board-row ${row ? "is-filled" : ""}">
        <span class="row-number">${rowIndex + 1}</span>
        <div class="tile-row">${tiles}</div>
        ${row ? `<button class="remove-row" type="button" data-remove="${rowIndex}" aria-label="${rowIndex + 1}번째 추측 삭제">×</button>` : `<span class="remove-spacer"></span>`}
      </div>
    `;
  }).join("");
}

function renderCandidates() {
  state.candidates = filterCandidates(words, state.rows);
  candidateCount.textContent = state.candidates.length;
  resultStatus.textContent = state.rows.length ? `${state.rows.length}개 추측 적용` : "전체 데이터";
  emptyResult.hidden = state.candidates.length !== 0;

  candidateList.innerHTML = state.candidates.map((candidate, index) => `
    <article class="candidate">
      <span class="candidate-index">${String(index + 1).padStart(2, "0")}</span>
      <div>
        <h3>${candidate.word}</h3>
        <p aria-label="자모 분해">${candidate.jamo.map((jamo) => `<span>${jamo}</span>`).join("")}</p>
      </div>
    </article>
  `).join("");
}

function render() {
  renderBoard();
  renderCandidates();
}

function addGuess(word, states = Array(JAMO_COUNT).fill("absent")) {
  const jamo = decomposeHangul(word);

  if (!word.trim()) {
    formMessage.textContent = "추측 단어를 먼저 입력해 주세요.";
    formMessage.dataset.type = "error";
    guessInput.focus();
    return false;
  }

  if (jamo.length !== JAMO_COUNT) {
    formMessage.textContent = `분해 결과가 ${jamo.length}자모예요. 정확히 12자모인 단어를 입력해 주세요.`;
    formMessage.dataset.type = "error";
    guessInput.focus();
    return false;
  }

  if (state.rows.length >= MAX_ROWS) {
    formMessage.textContent = "추측은 최대 6개까지 입력할 수 있어요.";
    formMessage.dataset.type = "error";
    return false;
  }

  state.rows.push({ word, jamo, states: [...states] });
  formMessage.textContent = `${word} → ${jamo.join(" · ")}`;
  formMessage.dataset.type = "success";
  guessInput.value = "";
  render();
  return true;
}

guessForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addGuess(guessInput.value.trim());
});

board.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-tile]");
  const removeButton = event.target.closest("[data-remove]");

  if (tile) {
    const rowIndex = Number(tile.dataset.row);
    const tileIndex = Number(tile.dataset.tile);
    const currentState = state.rows[rowIndex].states[tileIndex];
    const nextState = TILE_STATES[(TILE_STATES.indexOf(currentState) + 1) % TILE_STATES.length];
    state.rows[rowIndex].states[tileIndex] = nextState;
    render();
  }

  if (removeButton) {
    state.rows.splice(Number(removeButton.dataset.remove), 1);
    formMessage.textContent = "추측을 삭제했습니다.";
    formMessage.dataset.type = "success";
    render();
  }
});

document.querySelector("#reset-button").addEventListener("click", () => {
  state.rows = [];
  formMessage.textContent = "한글을 입력하면 기본 자모 12개로 자동 분해합니다.";
  delete formMessage.dataset.type;
  guessInput.value = "";
  render();
  guessInput.focus();
});

document.querySelector("#example-button").addEventListener("click", () => {
  state.rows = [];
  const guess = decomposeHangul("작은며느리");
  const answer = words.find(({ word }) => word === "미관말직");
  addGuess("작은며느리", scoreGuess(answer.jamo, guess));
  formMessage.textContent = "예시를 불러왔습니다. 미관말직과 일치하는 표준 판정 결과예요.";
  formMessage.dataset.type = "success";
});

render();
