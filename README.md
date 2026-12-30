# Turtle Soup (海龟汤)

A bilingual puzzle game with an AI host. You read a strange short story, ask yes/no questions, and work out what really happened.

**[Play the live demo](https://turtle-soup-p8ch.onrender.com)** (free hosting, so the first load can take about 30 seconds)

![Asking the AI host questions about a puzzle](docs/gameplay.jpg)

## Features

- **AI host:** ask questions in your own words, in English or Chinese
- **10 illustrated puzzles** in each language, from easy to hard
- **Clue tracking** that shows how close you are to the full answer
- **Always playable:** a built-in rule engine takes over if the AI is unavailable

![Puzzle menu](docs/home.jpg)

## How it works

```mermaid
flowchart LR
    A[Player's question] --> B[Node.js server]
    B --> C[LLM]
    C --> D{Valid reply?}
    D -- yes --> E[Verdict and clues]
    D -- no, or the call failed --> F[Rule engine]
    F --> E
```

1. The browser sends the question to `POST /api/judge`.
2. The server adds the puzzle's hidden answer and judging rules, then asks the LLM for a JSON verdict: `solved`, `close`, `yes`, `no`, `irrelevant` or `unknown`.
3. The server checks the reply. It rejects unknown verdicts and ignores clues that don't belong to the puzzle.
4. If the call fails or the reply is invalid, a keyword-based rule engine answers instead.

The API key stays on the server and is never sent to the browser.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | HTML, CSS and JavaScript |
| Backend | Node.js, with no npm dependencies |
| AI | Gemini, or any OpenAI-compatible API |
| Tests | Node.js test runner |
| Deployment | Docker, Render |

## Run locally

You need Node.js 24.

```bash
git clone https://github.com/ninoshen/turtle-soup.git
cd turtle-soup
npm start
```

Open http://localhost:8000. Without an API key, the game uses the rule engine.

To turn on the AI host:

```bash
LLM_API_KEY=your-key LLM_MODEL=gpt-4o-mini npm start
```

See [.env.example](.env.example) for the Gemini settings.

## Tests

```bash
npm test
```

The tests cover the rule engine, the AI prompt and the reply validation. They also check that every puzzle can be solved.

## Project structure

```
server.mjs        Web server, LLM calls and reply validation
web/app.js        Game interface
web/judge.js      Rule engine
web/puzzles.js    Puzzles in both languages
tests/            Unit tests
```

## Next steps

- Make the AI's verdicts more consistent between similar questions
- Keep puzzle answers on the server only
- Add rate limiting to the API
