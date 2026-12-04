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
type R = () => number;
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: R, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;

export const STAGES = 3;

/** Short story line that opens the game for each course. */
export function introFor(trackName: string): string {
  const n = trackName.toLowerCase();
  if (n.includes('cyber')) return '🔐 <b>Cyber vault</b>\nThe name you want is locked behind 3 encrypted keys. Decrypt all of them to open the vault.';
  if (n === 'ai' || n.includes('ai')) return '🤖 <b>AI lab</b>\nThe name you want is hidden inside a model. Pass 3 tests (pattern, prediction, accuracy) to read it.';
  return '💻 <b>Code lock</b>\nThe name you want is protected by 3 pieces of code. Read each one and tell the lock what it prints.';
}

/** Who should this new player look for? The same-gender player that the fewest people look for so far (random on ties). */
export function pickTarget<T extends { studentId: number; lookedForBy: number }>(candidates: readonly T[], r: R = Math.random): T | undefined {
  if (!candidates.length) return undefined;
  const min = Math.min(...candidates.map((c) => c.lookedForBy));
  const best = candidates.filter((c) => c.lookedForBy === min);
  return best[Math.floor(r() * best.length)];
}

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
    { stage: 1, title: 'Caesar cipher', answer: w1!, hint: `The key word is a computer term with ${w1!.length} letters and it starts with "${w1![0]}".`, prompt: `Every letter was moved FORWARD by ${k} places in the alphabet (A→${shiftChar('A', k)}).\nDecrypt it by moving each letter BACK ${k} places:\n\n<code>${caesar(w1!, k)}</code>` },
    { stage: 2, title: 'Base64 and hex', answer: w2!.toLowerCase(), hint: `Type the answer in lowercase. It has ${w2!.length} letters and starts with "${w2![0]!.toLowerCase()}".`, prompt: `Decode this Base64 text into the secret word:\n\n<code>${Buffer.from(w2!.toLowerCase()).toString('base64')}</code>\n\nTip: use an online Base64 decoder, or run <code>echo TEXT | base64 -d</code> in a terminal.` },
    { stage: 3, title: 'Vigenère cipher', answer: w3!, hint: `The first letter: ${w3![0]} was shifted by ${key[0]} (${key.charCodeAt(0) - 65}). The word has ${w3!.length} letters.`, prompt: `Each letter was moved FORWARD by the matching letter of the key <b>${key}</b> (A=0, B=1, C=2 …), repeating the key.\nDecrypt it by moving BACK:\n\n<code>${vigenere(w3!, key)}</code>\n\nIn hex the key is <code>${toHex(key)}</code>.` },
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
    { stage: 1, title: 'Read the code', answer: rev, hint: `reverse() flips the order of the letters. The output has ${rev.length} letters and starts with "${rev[0]}".`, prompt: `What does this print? (type exactly the output)\n\n<pre>console.log("${w}".split("").reverse().join(""));</pre>` },
    { stage: 2, title: 'Arrays', answer: String(filtered), hint: 'Step 1: multiply every number. Step 2: keep only the ones bigger than the limit. Step 3: count what is left.', prompt: `What does this print? (a number)\n\n<pre>const n = [${nums.join(', ')}];\nconsole.log(n.map(x => x * ${m}).filter(x => x > ${t}).length);</pre>` },
    { stage: 3, title: 'Strings', answer: out3, hint: `The output has ${out3.length} letters, all in capitals, and starts with "${out3[0]}".`, prompt: `What does this print? (type exactly the output)\n\n<pre>console.log("${w3}".slice(${a}, ${a + b}).toUpperCase());</pre>\n\nTip: slice(start, end) includes start and excludes end. Counting starts at 0.` },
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
    { stage: 1, title: 'Find the pattern', answer: String(start + 4 * step), hint: 'Subtract each number from the next one. The gap is always the same. Add that gap to the last number.', prompt: `A model sees this sequence. What number comes next?\n\n<code>${seq.join(', ')}, ?</code>` },
    { stage: 2, title: 'A tiny model', answer: String(w * x + b), hint: 'Multiply first (the number in front of x times x), then add the last number.', prompt: `A linear model learned <code>y = ${w}·x + ${b}</code>.\nWhat does it predict for x = ${x}?` },
    { stage: 3, title: 'Measure it', answer: String(correct * 20), hint: 'Count the places where both lists match. Divide by 5 and multiply by 100.', prompt: `True labels:  <code>[${truth.join(', ')}]</code>\nPredictions: <code>[${pred.join(', ')}]</code>\n\nWhat is the accuracy in percent? (a number, e.g. 60)` },
  ];
}

function shuffle<T>(r: R, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Three puzzles for the student's track. Unknown tracks fall back to Full Stack. */
export function puzzlesFor(trackName: string, seed: number): EventPuzzle[] {
  const r = rng(seed);
  const n = trackName.toLowerCase();
  if (n.includes('cyber')) return cyber(r);
  if (n === 'ai' || n.includes('ai')) return ai(r);
  return fullstack(r);
}

export const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^["'`]+|["'`]+$/g, '');
export const isCorrect = (given: string, answer: string) => normalize(given) === normalize(answer);

/** Same-gender ring: everyone is someone's target exactly once, nobody gets themselves. Needs 2+ people. */
export function ring<T>(ids: readonly T[], r: R = Math.random): Map<T, T> {
  const out = new Map<T, T>();
  if (ids.length < 2) return out;
  const order = shuffle(r, ids);
  order.forEach((id, i) => out.set(id, order[(i + 1) % order.length]!));
  return out;
}
