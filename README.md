# 꼬오오오오들 도우미 · Koooordle Solver

꼬오오오오들(꼬들)의 색상 힌트를 입력하면 가능한 정답을 찾아주는 바닐라 JavaScript 웹 도구입니다.

A Vanilla JavaScript web tool that finds possible Koooordle answers from the tile colors entered by the user.

## 한국어

### 주요 기능

- 한글 단어를 기본 자모로 자동 분해
- 복합 모음, 쌍자음, 겹받침 분해
- 회색·노란색·초록색 결과를 이용한 정답 필터링
- 반복 자모 개수를 고려한 판정
- 최대 6개의 추측 입력
- 데스크톱 및 모바일 화면 지원

### 실행하기

**[여기를 눌러 실행하세요](https://silverisiron.github.io/koooordle-solver/)**

### 정답 데이터 추가하기

단어를 공백이나 줄바꿈으로 구분하여 `words.txt`에 작성합니다.

```text
한국경제
국민경제 경제성장
국제정세
```

다음 명령을 실행하면 각 단어를 자모로 분해하여 `src/data/words.json`에 추가합니다.

```bash
pnpm run import-words words.txt
```

입력 내부 또는 기존 데이터와 중복되는 단어, 12자모가 아닌 단어가 있으면 오류가 발생하며 JSON은 변경되지 않습니다.

## English

### Features

- Automatically decomposes Korean words into basic jamo
- Splits compound vowels, double consonants, and final consonant clusters
- Filters candidates using gray, yellow, and green tile results
- Handles repeated jamo using Wordle-style letter counts
- Supports up to six guesses
- Responsive desktop and mobile layout

### Run

**[click me](https://silverisiron.github.io/koooordle-solver/)**


### Import answer data

Add words to `words.txt`, separated by whitespace or line breaks, and run:

```bash
pnpm run import-words words.txt
```

The importer rejects duplicate words and words that do not decompose into exactly 12 jamo. The JSON file remains unchanged when validation fails.

## 데이터 출처 · Data Source

정답 단어 데이터는 아래 블로그의 공개 목록을 참고했습니다. 

The answer list was collected from the public blog post below. 

- 블로그 · Blog: **[구준희님 / 네이버 블로그](https://blog.naver.com/koo___woo/223108970546)**

단어 데이터의 권리는 원저작자 및 해당 출처에 있습니다.

Rights to the collected word data belong to its original author and source.

- 꼬오오오오들 플레이하기· Play koooordle: **[꼬오오오오들](https://koooo.kordle.kr/)**
