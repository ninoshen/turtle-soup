# 主持人判定规则 (Judge Rules)

The host is a rule engine today; an LLM judge will implement the same
contract later. Every player message gets exactly one verdict, decided
in this priority order — earlier rules win:

## 1. solved — 猜对汤底
Any of:
- The message contains a `solution` keyword (the truth's signature word).
- The message mentions **2 or more core concepts** of the truth.
- Across the whole game, the player has now discovered **all core
  concepts** (cumulative — asking your way there counts, you do not
  have to recite the whole truth in one sentence).

Host celebrates and reveals the truth.

## 2. close — 摸到边了
- The message is a guess-like statement (14+ characters) mentioning
  **exactly 1 core concept**.

Host says which direction is right (the concept's label) and asks the
player to complete the thought. It never says "close" for words that
already appear in the surface story — those are not discoveries.

## 3. yes / no / irrelevant — 回答提问
- The message matches a known `fact`; the longest keyword match wins
  (so "电梯按钮" beats "电梯").

Host answers 是 / 不是 / 无关 only.

## 4. unknown — 接不住
- Nothing matched.

Host admits it cannot answer in 是/不是 form and suggests asking about
人物 / 原因 / 身体 / 物品 instead of guessing a verdict.

## Definitions
- **Core concept**: one load-bearing piece of the hidden truth, defined
  per puzzle as `{ label, keywords }`. The label is safe to say out
  loud ("和她的身体条件有关"); keywords are what the player might type.
- **Fact**: a yes/no/irrelevant question the host knows how to answer,
  defined per puzzle as `{ keywords, answer }`.
- Surface-story words (水 in the bar puzzle, 电梯 in the elevator
  puzzle) may be facts, but are never core concepts.

## Known limits of the rule engine
- Paraphrases outside the keyword lists fall to `unknown`.
- Negation ("她不是因为怕电梯吧") is not parsed; the fact match still
  answers the underlying proposition.
- Both are exactly what the LLM judge replaces, keeping this contract.
