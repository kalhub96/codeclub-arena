import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { QuestionItem } from '../src/services/questionTemplate.js';

const items = JSON.parse(readFileSync(new URL('../data/questions/generated.json', import.meta.url), 'utf8')) as unknown[];

describe('generated question bank', () => {
  it('has 800+ questions and every one passes the import rules', () => {
    expect(items.length).toBeGreaterThanOrEqual(800);
    for (const [i, q] of items.entries()) {
      const r = QuestionItem.safeParse(q);
      expect(r.success, `#${i}`).toBe(true);
    }
  });
  it('has unique ids and unique prompts per language', () => {
    const q = items as { external_id: string; language: string; prompt: string }[];
    expect(new Set(q.map((x) => x.external_id)).size).toBe(q.length);
    expect(new Set(q.map((x) => x.language + x.prompt)).size).toBe(q.length);
  });
  it('covers all 16 languages', () => {
    expect(new Set((items as { language: string }[]).map((x) => x.language)).size).toBe(16);
  });
});
