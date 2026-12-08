import { describe, expect, it } from 'vitest';
import { awardXp } from '../src/services/xp.js';
import { effectiveBadge } from '../src/services/badges.js';
import { scoreStats, type Stats } from '../src/services/flags.js';
import { timeLeftMs } from '../src/services/questions.js';

const base: Stats = { answered: 20, firstTry: 12, medianSec: 25, stdevSec: 15, hardAnswered: 8, hardFirstTry: 4 };
const q = { prompt: 'x', options: ['a', 'b'] };

describe('timer', () => {
  it('late answers earn half XP, never zero', () => {
    expect(awardXp({ base: 20, attempt: 1, hintsUsed: 0, late: true })).toBe(10);
    expect(awardXp({ base: 1, attempt: 1, hintsUsed: 0, late: true })).toBe(1);
  });
  it('time left counts down from first show and stops at 0', () => {
    const t0 = new Date(0);
    expect(timeLeftMs(q, t0, 10_000, 60)).toBeGreaterThan(40_000);
    expect(timeLeftMs(q, t0, 10 * 60_000, 60)).toBe(0);
    expect(timeLeftMs(q, t0, 0, 0)).toBeNull();
  });
});
describe('flags', () => {
  it('normal students are not flagged', () => expect(scoreStats(base)).toBeNull());
  it('too little data is not flagged', () => expect(scoreStats({ ...base, answered: 5, firstTry: 5, medianSec: 3 })).toBeNull());
  it('accurate alone or fast alone is not flagged', () => {
    expect(scoreStats({ ...base, firstTry: 20 })).toBeNull();
    expect(scoreStats({ ...base, medianSec: 4 })).toBeNull();
  });
  it('accurate + fast + even timing + hard is high', () => {
    const f = scoreStats({ answered: 30, firstTry: 29, medianSec: 5, stdevSec: 1, hardAnswered: 10, hardFirstTry: 10 });
    expect(f?.level).toBe('high');
    expect(f?.reasons.length).toBeGreaterThan(2);
  });
  it('accurate + fast is medium', () => expect(scoreStats({ ...base, firstTry: 18, medianSec: 12 })?.level).toBe('medium'));
});
describe('verification cap', () => {
  it('caps at Gold until verified', () => {
    expect(effectiveBadge(20000, false)).toBe('Gold');
    expect(effectiveBadge(3500, false)).toBe('Gold');
    expect(effectiveBadge(20000, true)).toBe('Adamantium');
    expect(effectiveBadge(1600, false)).toBe('Gold');
    expect(effectiveBadge(100, false)).toBe('Bronze');
  });
});
