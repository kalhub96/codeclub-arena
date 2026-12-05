# How to add a new event game

> **Easiest way (no code):** send `/newgame` to the bot as an admin. It shows the format: a title, a track and 2 to 5 lines of `question | answer`. Manage them with `/games`, `/delgame id` and `/gameon id`. Students get a random game for their course, and the built-in puzzles below are used only when no admin game exists. The rest of this page is for writing a generated (randomised) game in code.


A "game" is the set of puzzles a student solves in the event to reveal their hidden person. Each course
(track) has its own game. Everything lives in **one file**: `src/services/eventPuzzles.ts`.

You never touch pairing, names or the gender rule. A game only makes puzzles; `events.ts` decides who is
hidden (always someone of the same gender) and when to reveal. So a new game cannot break the gender rule.

## The 3 steps

### 1. Write a function that builds the puzzles

It gets `r`, a seeded random generator (same player = same puzzles), and returns a list of stages.

```ts
// ---------- DevOps: read the shell ----------
const OPS_WORDS = ['docker', 'deploy', 'server', 'branch', 'commit', 'pipeline'];
const PORTS = [
  { q: 'Which port does HTTPS use by default?', a: '443' },
  { q: 'Which port does SSH use by default?', a: '22' },
  { q: 'Which port does PostgreSQL use by default?', a: '5432' },
];

function devops(r: R): EventPuzzle[] {
  const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 1, 9);
  const port = pick(r, PORTS);
  const w = pick(r, OPS_WORDS);
  return [
    { stage: 1, title: 'Shell math', answer: String(a * b + c),
      prompt: `What does this print? (a number)\n\n<pre>echo $(( ${a} * ${b} + ${c} ))</pre>` },
    { stage: 2, title: 'Ports', answer: port.a,
      prompt: `${port.q}\n\n(a number)` },
    { stage: 3, title: 'Pipes', answer: w.toUpperCase(),
      prompt: `What does this print? (type exactly the output)\n\n<pre>echo "${w}" | tr a-z A-Z</pre>` },
  ];
}
```

Rules for a puzzle `{ stage, title, prompt, answer }`:

| Field | Rule |
|---|---|
| `stage` | 1, 2, 3 … in order |
| `title` | short, shown as the stage name |
| `prompt` | the question. Only these tags work: `<b>`, `<code>`, `<pre>`. Write `&lt;` / `&amp;` if you need a literal `<` or `&` |
| `answer` | a string. Players are compared **without case, extra spaces or surrounding quotes**, so `"Docker"`, `" docker "` and `"docker"` all match. Numbers are strings: `String(42)` |

Good puzzles have exactly **one** possible answer (the tests cannot check this: you must), do not simply
print the answer in the prompt, and are
generated from `r` (not `Math.random()`), so the player gets the same puzzle every time they open the app.

Helpers you can import from the same file: `int(r, lo, hi)`, `pick(r, list)`, `shuffle(r, list)`,
`caesar(text, k)`, `vigenere(text, key, dir)`.

### 2. Register it

At the bottom of the same file, add one line to `GAMES`:

```ts
export const GAMES: EventGame[] = [
  { id: 'cyber',  matches: (n) => n.includes('cyber'),  build: cyber },
  { id: 'ai',     matches: (n) => n === 'ai' || n.includes('ai'), build: ai },
  { id: 'devops', matches: (n) => n.includes('devops'), build: devops },   // <- new
];
```

`matches` receives the **course name in lower case** (the names come from `src/scripts/seed.ts`:
`Full Stack`, `Cyber`, `AI`). The first game that matches is used. Any course with no game uses
the Full Stack game.

A new course also needs to exist in the database: add it to `CATALOG` in `src/scripts/seed.ts` and run
`npm run seed`.

### 3. Test it

```bash
npm test
```

`tests/events.test.ts` automatically checks **every** registered game: it builds puzzles for 100 seeds and
fails if a game has no stages, an empty answer (or one with spaces around it), a wrong stage number,
unsupported tags, or gives different puzzles for the same seed. You do not have to write a test to get this safety net.
It is still worth adding one test that proves your answers are *correct* (see the Cyber and AI tests for
examples: they re-compute the answer from the prompt).

## Things you can change per game

- **Number of stages:** return 1, 5 or 10 puzzles. The bot and the Mini App show "Stage 2 of N" from the
  list length.
- **No new database migration is needed.** Puzzles are stored as JSON on the player's row.

## What a game must never do

- Never put a person's name, gender or any student data in a puzzle.
- Never use `Math.random()` or `Date.now()` in `build` (puzzles must be repeatable).
- Never remove the check that the target is a same-gender peer in `revealTarget` (`events.ts`).
