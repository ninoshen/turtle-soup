# AI 海龟汤 (Turtle Soup)

![Turtle Soup — the AI host answers only yes / no / irrelevant](docs/social-preview-en.png)

A lateral-thinking puzzle game （海龟汤）: the host tells a strange little
story, the player may only ask questions that can be answered
**yes / no / irrelevant**, and has to reconstruct the hidden truth.
Bilingual （中文 / English), with an entry screen, hints, a progress bar,
and a celebration when you fish out the truth.

Built because a search box is boring. Inspired by the interactive games
in Mira, the AI companion I helped build at RooRiva; the night-garden
palette (deep green, ivory, gold) comes from RooRiva's design system.

## Play

**Live demo: https://turtle-soup-p8ch.onrender.com**
(free tier — first load may take ~30s to wake up)

Or run it locally:

```bash
node server.mjs
# open http://localhost:8000
```

No build step, no dependencies. 10 puzzles in each language.

## The AI host

With an API key, the host is an LLM judging any phrasing against the
hidden truth under the contract in [JUDGE_RULES.md](JUDGE_RULES.md)
(solved > close > yes/no/irrelevant > unknown; surface-story words are
not discoveries; never leak the truth). Without a key it falls back to
the unit-tested rule engine in `web/judge.js`, so the game always runs.

```bash
LLM_API_KEY=... LLM_MODEL=gpt-4o-mini node server.mjs
# any OpenAI-compatible endpoint: LLM_BASE_URL=https://.../v1
```

See `.env.example`. `GET /api/health` reports which engine is live.

## Deploy

```bash
docker build -t turtle-soup .
docker run -p 8000:8000 -e LLM_API_KEY=... turtle-soup
```

Any host that runs a Node process or a container works (Fly.io,
Railway, Render, a VPS). Set `LLM_API_KEY` in its environment and share
the URL.

## Tests

```bash
npm test
```
