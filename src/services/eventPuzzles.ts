import type { EventPuzzle } from '../db/schema.js';

/** Small seeded random generator (same seed = same puzzles). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type R = () => number;
export const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T,>(r: R, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

export const STAGES = 3;

// ---------- Cyber: decrypt the key ----------
const WORDS = ['FIREWALL', 'PACKET', 'ROUTER', 'MALWARE', 'PHISHING', 'ENCRYPT', 'PASSWORD', 'NETWORK', 'SERVER', 'TOKEN', 'SOCKET', 'BINARY'];
const shiftChar = (c: string, k: number) => String.fromCharCode(((c.charCodeAt(0) - 65 + k + 26 * 10) % 26) + 65);
export const caesar = (text: string, k: number) => [...text].map((c) => shiftChar(c, k)).join('');
export const vigenere = (text: string, key: string, dir: 1 | -1 = 1) =>
  [...text].map((c, i) => shiftChar(c, dir * (key.charCodeAt(i % key.length) - 65))).join('');
const toHex = (s: string) => [...s].map((c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join(' ');

function cyber(r: R): EventPuzzle[] {
  const [w1, w2, w3] = shuffle(r, WORDS);
  const k = int(r, 3, 23);
  const key = pick(r, ['CYBER', 'LOCK', 'HACK', 'SAFE']);
  return [
    { stage: 1, title: 'Caesar cipher', answer: w1!, prompt: `Every letter was moved FORWARD by ${k} places in the alphabet (A→${shiftChar('A', k)}).\nDecrypt it by moving each letter BACK ${k} places:\n\n<code>${caesar(w1!, k)}</code>` },
    { stage: 2, title: 'Base64 and hex', answer: w2!.toLowerCase(), prompt: `Decode this Base64 text into the secret word:\n\n<code>${Buffer.from(w2!.toLowerCase()).toString('base64')}</code>\n\nTip: use an online Base64 decoder, or run <code>echo TEXT | base64 -d</code> in a terminal.` },
    { stage: 3, title: 'Vigenère cipher', answer: w3!, prompt: `Each letter was moved FORWARD by the matching letter of the key <b>${key}</b> (A=0, B=1, C=2 …), repeating the key.\nDecrypt it by moving BACK:\n\n<code>${vigenere(w3!, key)}</code>\n\nIn hex the key is <code>${toHex(key)}</code>.` },
  ];
}

// ---------- Full Stack: read the JavaScript ----------
const JS_WORDS = ['coding', 'server', 'client', 'frontend', 'backend', 'database', 'button', 'router'];
function fullstack(r: R): EventPuzzle[] {
  const w = pick(r, JS_WORDS);
  const rev = [...w].reverse().join('');
  const nums = Array.from({ length: 5 }, () => int(r, 1, 9));
  const m = int(r, 2, 4);
  const t = int(r, 6, 14);
  const filtered = nums.map((n) => n * m).filter((n) => n > t).length;
  const w3 = pick(r, JS_WORDS.filter((x) => x !== w));
  const a = int(r, 1, 2), b = int(r, 3, 5);
  const out3 = w3.slice(a, a + b).toUpperCase();
  return [
    { stage: 1, title: 'Read the code', answer: rev, prompt: `What does this print? (type exactly the output)\n\n<pre>console.log("${w}".split("").reverse().join(""));</pre>` },
    { stage: 2, title: 'Arrays', answer: String(filtered), prompt: `What does this print? (a number)\n\n<pre>const n = [${nums.join(', ')}];\nconsole.log(n.map(x => x * ${m}).filter(x => x > ${t}).length);</pre>` },
    { stage: 3, title: 'Strings', answer: out3, prompt: `What does this print? (type exactly the output)\n\n<pre>console.log("${w3}".slice(${a}, ${a + b}).toUpperCase());</pre>\n\nTip: slice(start, end) includes start and excludes end. Counting starts at 0.` },
  ];
}

// ---------- AI: patterns, models, metrics ----------
function ai(r: R): EventPuzzle[] {
  const start = int(r, 2, 9), step = int(r, 3, 7);
  const seq = [0, 1, 2, 3].map((i) => start + i * step);
  const w = int(r, 2, 5), b = int(r, 1, 9), x = int(r, 4, 9);
  const truth = Array.from({ length: 5 }, () => int(r, 0, 1));
  const pred = truth.map((v) => v);
  const flips = shuffle(r, [0, 1, 2, 3, 4]).slice(0, int(r, 1, 3));
  for (const i of flips) pred[i] = 1 - pred[i]!;
  const correct = 5 - flips.length;
  return [
    { stage: 1, title: 'Find the pattern', answer: String(start + 4 * step), prompt: `A model sees this sequence. What number comes next?\n\n<code>${seq.join(', ')}, ?</code>` },
    { stage: 2, title: 'A tiny model', answer: String(w * x + b), prompt: `A linear model learned <code>y = ${w}·x + ${b}</code>.\nWhat does it predict for x = ${x}?` },
    { stage: 3, title: 'Measure it', answer: String(correct * 20), prompt: `True labels:  <code>[${truth.join(', ')}]</code>\nPredictions: <code>[${pred.join(', ')}]</code>\n\nWhat is the accuracy in percent? (a number, e.g. 60)` },
  ];
}

export function shuffle<T>(r: R, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// =====================================================================================
//  THE GAME REGISTRY.  One entry = one game. To add a game, see docs/ADD-A-GAME.md.
//  The first entry whose `matches` returns true for the student's course name is used.
// =====================================================================================
export type EventGame = {
  /** Short unique id, e.g. 'cyber'. */
  id: string;
  /** Does this game belong to the course with this name? (the name is already lower-case) */
  matches: (courseNameLower: string) => boolean;
  /**
   * Builds ONE player's puzzles. `r` is a seeded random generator, so the same player always gets the same
   * puzzles. Return 1 or more stages. Players finish when they solve the last one.
   */
  build: (r: R) => EventPuzzle[];
};

export const GAMES: EventGame[] = [
  { id: 'cyber', matches: (n) => n.includes('cyber'), build: cyber },
  { id: 'ai', matches: (n) => n === 'ai' || n.includes('ai'), build: ai },
];

/** Used for any course that has no game of its own. */
export const FALLBACK_GAME: EventGame = { id: 'fullstack', matches: () => true, build: fullstack };

export const gameFor = (trackName: string): EventGame => {
  const n = trackName.toLowerCase();
  return GAMES.find((g) => g.matches(n)) ?? FALLBACK_GAME;
};

/** The puzzles for the student's course. Unknown courses fall back to Full Stack. */
export function puzzlesFor(trackName: string, seed: number): EventPuzzle[] {
  return gameFor(trackName).build(rng(seed));
}

export const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^["'`]+|["'`]+$/g, '');
export const isCorrect = (given: string, answer: string) => normalize(given) === normalize(answer);

/** Who should a new player look for? The same-gender player that the fewest people look for so far (random on ties). */
export function pickTarget<T extends { studentId: number; lookedForBy: number }>(candidates: readonly T[], r: R = Math.random): T | undefined {
  if (!candidates.length) return undefined;
  const min = Math.min(...candidates.map((c) => c.lookedForBy));
  const best = candidates.filter((c) => c.lookedForBy === min);
  return best[Math.floor(r() * best.length)];
}

/** Same-gender ring: everyone is someone's target exactly once, nobody gets themselves. Needs 2+ people. */
export function ring<T>(ids: readonly T[], r: R = Math.random): Map<T, T> {
  const out = new Map<T, T>();
  if (ids.length < 2) return out;
  const order = shuffle(r, ids);
  order.forEach((id, i) => out.set(id, order[(i + 1) % order.length]!));
  return out;
}

export type PromptBlock = { t: 'text' | 'b' | 'code' | 'pre'; v: string };
/** Turns a puzzle prompt (<b>, <code>, <pre> tags) into safe structured parts, so the Mini App never uses innerHTML. */
export function promptBlocks(prompt: string): PromptBlock[] {
  const un = (x: string) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const out: PromptBlock[] = [];
  const re = /<(code|pre|b)>([\s\S]*?)<\/\1>/g;
  let i = 0;
  for (let m = re.exec(prompt); m; m = re.exec(prompt)) {
    if (m.index > i) out.push({ t: 'text', v: un(prompt.slice(i, m.index)) });
    out.push({ t: m[1] as PromptBlock['t'], v: un(m[2]!) });
    i = re.lastIndex;
  }
  if (i < prompt.length) out.push({ t: 'text', v: un(prompt.slice(i)) });
  return out.filter((b) => b.v !== '');
}

// ---------- Games written by admins ----------
export type GameDraft = { title: string; track: string; puzzles: EventPuzzle[] };
const escHtml = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Admin format, one line per puzzle:
 *   Game title | track            (track: cyber, fullstack, ai or all; default all)
 *   Question text | answer        (2 to 5 lines; write \n for a new line, `backticks` for code)
 */
export function parseGame(text: string): GameDraft | { error: string } {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 3) return { error: 'Need a title line and at least 2 puzzle lines.' };
  const [head, ...rest] = lines;
  const [titleRaw, trackRaw = 'all'] = head!.split('|').map((x) => x.trim());
  if (!titleRaw || titleRaw.length < 3 || titleRaw.length > 60) return { error: 'Title must be 3 to 60 characters.' };
  if (rest.length > 5) return { error: 'At most 5 puzzles per game.' };
  const puzzles: EventPuzzle[] = [];
  for (const [i, line] of rest.entries()) {
    const cut = line.lastIndexOf('|');
    const q = line.slice(0, cut).trim().replace(/^\d+[.)]\s*/, '');
    const answer = line.slice(cut + 1).trim();
    if (cut < 1 || !q || !answer) return { error: `Line ${i + 2}: use  question | answer` };
    if (q.length > 600 || answer.length > 120) return { error: `Line ${i + 2}: question max 600, answer max 120 characters.` };
    const prompt = escHtml(q.replace(/\\n/g, '\n')).replace(/`([^`\n]+)`/g, '<code>$1</code>');
    puzzles.push({ stage: i + 1, title: `Puzzle ${i + 1}`, prompt, answer });
  }
  return { title: titleRaw, track: (trackRaw || 'all').toLowerCase(), puzzles };
}
