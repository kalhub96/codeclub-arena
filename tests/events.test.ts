import { describe, expect, it } from 'vitest';
import { caesar, FALLBACK_GAME, GAMES, gameFor, isCorrect, pickTarget, promptBlocks, puzzlesFor, ring, rng, STAGES, vigenere } from '../src/services/eventPuzzles.js';

const strip = (s: string) => s.replace(/<[^>]+>/g, '');
const run = (code: string) => {
  const out: string[] = [];
  new Function('console', code)({ log: (x: unknown) => out.push(String(x)) });
  return out.join('\n');
};

describe('ciphers', () => {
  it('round-trip', () => {
    expect(caesar(caesar('FIREWALL', 7), -7)).toBe('FIREWALL');
    expect(vigenere(vigenere('PACKET', 'CYBER'), 'CYBER', -1)).toBe('PACKET');
  });
});

describe('puzzles', () => {
  it('are deterministic per seed and always have 3 stages', () => {
    for (const t of ['Cyber', 'Full Stack', 'AI', 'Unknown']) {
      const a = puzzlesFor(t, 42), b = puzzlesFor(t, 42);
      expect(a).toEqual(b);
      expect(a).toHaveLength(STAGES);
    }
  });
  it('Cyber answers really decrypt the text shown', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const [p1, p2, p3] = puzzlesFor('Cyber', seed);
      const k = Number(/BACK (\d+) places/.exec(p1!.prompt)![1]);
      expect(caesar(/<code>([A-Z]+)<\/code>/.exec(p1!.prompt)![1]!, -k)).toBe(p1!.answer);
      expect(Buffer.from(/<code>([A-Za-z0-9=]+)<\/code>/.exec(p2!.prompt)![1]!, 'base64').toString()).toBe(p2!.answer);
      const key = /<b>([A-Z]+)<\/b>/.exec(p3!.prompt)![1]!;
      expect(vigenere(/<code>([A-Z]+)<\/code>/.exec(p3!.prompt)![1]!, key, -1)).toBe(p3!.answer);
    }
  });
  it('Full Stack answers equal what the shown JavaScript prints', () => {
    for (let seed = 1; seed <= 150; seed++) {
      for (const p of puzzlesFor('Full Stack', seed)) {
        const code = strip(/<pre>([\s\S]*?)<\/pre>/.exec(p.prompt)![1]!).replace(/&gt;/g, '>').replace(/&lt;/g, '<');
        expect(run(code)).toBe(p.answer);
      }
    }
  });
  it('AI answers are correct', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const [p1, p2, p3] = puzzlesFor('AI', seed);
      const seq = /<code>([\d, ]+), \?<\/code>/.exec(p1!.prompt)![1]!.split(', ').map(Number);
      expect(String(seq[3]! + (seq[1]! - seq[0]!))).toBe(p1!.answer);
      const m = /y = (\d+)·x \+ (\d+)<\/code>[\s\S]*x = (\d+)/.exec(p2!.prompt)!;
      expect(String(Number(m[1]) * Number(m[3]) + Number(m[2]))).toBe(p2!.answer);
      const arr = [...p3!.prompt.matchAll(/\[([\d, ]+)\]/g)].map((x) => x[1]!.split(', ').map(Number));
      expect(String(arr[0]!.filter((v, i) => v === arr[1]![i]).length * 20)).toBe(p3!.answer);
    }
  });
  it('answers are compared forgivingly', () => {
    expect(isCorrect('  Olleh ', 'olleh')).toBe(true);
    expect(isCorrect('"OLLEH"', 'olleh')).toBe(true);
    expect(isCorrect('hello', 'olleh')).toBe(false);
  });
});

describe('pairing ring', () => {
  it('everyone is a target exactly once and nobody gets themselves', () => {
    for (let n = 2; n <= 40; n++) {
      const ids = Array.from({ length: n }, (_, i) => i + 100);
      const m = ring(ids, rng(n));
      expect(m.size).toBe(n);
      expect(new Set(m.values()).size).toBe(n);
      for (const [a, b] of m) expect(a).not.toBe(b);
    }
  });
  it('needs at least two people', () => {
    expect(ring([1]).size).toBe(0);
    expect(ring([]).size).toBe(0);
  });
});

describe('prompt blocks (Mini App rendering)', () => {
  it('splits tags into safe parts and keeps text', () => {
    const b = promptBlocks('Key <b>CYBER</b> now:\n\n<code>XYZ</code>\n<pre>if (a &lt; b) {}</pre>');
    expect(b.map((x) => x.t)).toEqual(['text', 'b', 'text', 'code', 'text', 'pre']);
    expect(b[5]!.v).toBe('if (a < b) {}');
  });
  it('never leaves a tag in the text of any generated puzzle', () => {
    for (const t of ['Cyber', 'Full Stack', 'AI'])
      for (let seed = 1; seed <= 60; seed++)
        for (const p of puzzlesFor(t, seed)) for (const x of promptBlocks(p.prompt)) expect(x.v).not.toMatch(/<\/?(b|code|pre)>/);
  });
});

describe('game registry (checks EVERY registered game, including ones you add later)', () => {
  const all = [...GAMES, FALLBACK_GAME];
  it('ids are unique', () => {
    expect(new Set(all.map((g) => g.id)).size).toBe(all.length);
  });
  it('picks the right game per course', () => {
    expect(gameFor('Cyber').id).toBe('cyber');
    expect(gameFor('AI').id).toBe('ai');
    expect(gameFor('Full Stack').id).toBe('fullstack');
    expect(gameFor('Something new').id).toBe('fullstack');
  });
  for (const g of all) {
    it(`game "${g.id}" is well formed`, () => {
      for (let seed = 1; seed <= 100; seed++) {
        const a = g.build(rng(seed));
        expect(a).toEqual(g.build(rng(seed))); // repeatable
        expect(a.length).toBeGreaterThanOrEqual(1);
        a.forEach((z, i) => {
          expect(z.stage).toBe(i + 1);
          expect(z.title.trim()).not.toBe('');
          expect(z.prompt.trim()).not.toBe('');
          expect(z.answer.trim()).not.toBe('');
          // only <b>, <code>, <pre> tags are allowed in prompts
          expect(z.prompt.replace(/<\/?(b|code|pre)>/g, '')).not.toMatch(/<[a-zA-Z/]/);
          // the whole prompt must never equal the answer, and the answer is trimmed (players are compared trimmed)
          expect(z.prompt.trim().toLowerCase()).not.toBe(z.answer.trim().toLowerCase());
          expect(z.answer).toBe(z.answer.trim());
          expect(promptBlocks(z.prompt).length).toBeGreaterThan(0);
        });
      }
    });
  }
});

describe('live pairing (no minimum number of players)', () => {
  it('a lone player has nobody to look for yet', () => {
    expect(pickTarget([])).toBeUndefined();
  });
  it('prefers the player that the fewest people look for', () => {
    const c = [
      { studentId: 1, lookedForBy: 2 },
      { studentId: 2, lookedForBy: 0 },
      { studentId: 3, lookedForBy: 1 },
    ];
    for (let i = 1; i <= 50; i++) expect(pickTarget(c, rng(i))!.studentId).toBe(2);
  });
  it('works for any number of joiners, one after another, and nobody looks for themselves', () => {
    for (let n = 1; n <= 40; n++) {
      const r = rng(n);
      const players: { studentId: number; lookedForBy: number; target?: number }[] = [];
      for (let id = 1; id <= n; id++) {
        const t = pickTarget(players, r);
        const me = { studentId: id, lookedForBy: 0, target: t?.studentId };
        if (t) t.lookedForBy++;
        for (const w of players) if (w.target === undefined) { w.target = id; me.lookedForBy++; } // waiting players find the newcomer
        players.push(me);
      }
      for (const p of players) {
        if (n === 1) expect(p.target).toBeUndefined();
        else {
          expect(p.target).toBeDefined();
          expect(p.target).not.toBe(p.studentId);
        }
      }
      expect(Math.max(...players.map((p) => p.lookedForBy))).toBeLessThanOrEqual(2);
    }
  });
});
