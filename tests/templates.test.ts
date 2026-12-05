import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseTemplate, parseTemplates, QuestionItem } from '../src/services/questionTemplate.js';

const block = (extra = '') => `id: t-001
language: Python
level: 2
question: What does this print?

print(1 + 1)
options:
+ 2
- 11
- 3
hint: Add the numbers.
code: python
print(1 + 1)${extra}`;

describe('question template format', () => {
  it('reads a question that continues over several lines, and an optional id', () => {
    const r = parseTemplate(block());
    expect(r.errors).toEqual([]);
    const q = QuestionItem.parse(r.item);
    expect(q.external_id).toBe('t-001');
    expect(q.prompt).toBe('What does this print?\n\nprint(1 + 1)');
    expect(q.answer).toBe('2');
  });
  it('still reads the old one-line format', () => {
    const q = QuestionItem.parse(parseTemplate('language: HTML\nlevel: 1\nquestion: Which tag is biggest?\noptions:\n+ <h1>\n- <h6>\ncode: html\n<h1>Hi</h1>').item);
    expect(q.prompt).toBe('Which tag is biggest?');
    expect(q.external_id).toBeUndefined();
  });
  it('splits many questions on a line with ---', () => {
    const r = parseTemplates(`${block()}\n---\n${block().replace('t-001', 't-002')}\n---\nlanguage: HTML`);
    expect(r).toHaveLength(3);
    expect(r[0]!.item).toBeDefined();
    expect(r[2]!.errors.length).toBeGreaterThan(0); // incomplete block: readable problems, not a crash
  });
  it('options that start with a dash are fine', () => {
    const r = parseTemplate('language: Linux/Bash\nlevel: 3\nquestion: Permissions?\noptions:\n+ -rwx---r-x\n- -rw-r--r--\ncode: bash\nchmod 705 f');
    expect(QuestionItem.parse(r.item).answer).toBe('-rwx---r-x');
  });
});

describe('the exported .txt question file', () => {
  const json = JSON.parse(readFileSync(new URL('../data/questions/generated.json', import.meta.url), 'utf8')) as { external_id: string; prompt: string; answer: string; options: string[] }[];
  const txt = parseTemplates(readFileSync(new URL('../data/questions/generated-questions.txt', import.meta.url), 'utf8'));
  it('has 800+ questions that all read back identically', () => {
    expect(txt.length).toBeGreaterThanOrEqual(800);
    expect(txt).toHaveLength(json.length);
    txt.forEach((t, i) => {
      expect(t.errors, `#${i + 1}`).toEqual([]);
      const q = QuestionItem.parse(t.item);
      expect(q.external_id).toBe(json[i]!.external_id);
      expect(q.prompt).toBe(json[i]!.prompt.trimEnd());
      expect(q.options).toEqual(json[i]!.options);
      expect(q.answer).toBe(json[i]!.answer);
    });
  });
});
