import { describe, expect, it } from 'vitest';
import { parseTemplate, QuestionItem, splitTemplates } from '../src/services/questionTemplate.js';

const TWO = `language: Python
level: 2
question: What does this print?

d = {"b": 8, "x": 1, "a": 4}
d["b"] += 2
print(d.get("q", 26) + d["b"])
options:
+ 36
- 10
- 16
- 28
hint: get returns the default when the key is missing.
hint: Work out d first, then the print.
tip: dict.get(key, default) never crashes on a missing key; d[key] does.
code: python
d = {"b": 8, "x": 1, "a": 4}
d["b"] += 2
print(d.get("q", 26) + d["b"])
# prints: 36
note: Use .get() when reading optional fields from JSON.

language: Python
level: 1
question: What does this print?

w = "server"
print(w.upper().count("R") + len(w))
options:
+ 8
- -4
- 6
- 2
hint: upper() makes every letter a capital.
tip: String methods return a NEW string.
code: python
w = "server"
print(w.upper().count("R") + len(w))
# prints: 8
note: Normalising case is step one of comparing input.`;

describe('many questions in one message', () => {
  it('splits and parses both, keeping the code lines in the question', () => {
    const blocks = splitTemplates('/addquestion\n' + TWO);
    expect(blocks).toHaveLength(2);
    const items = blocks.map((b) => parseTemplate(b));
    for (const r of items) { expect(r.errors).toEqual([]); expect(QuestionItem.safeParse(r.item).success).toBe(true); }
    const a = items[0]!.item as { prompt: string; answer: string; options: string[]; snippet: string };
    expect(a.prompt).toContain('print(d.get("q", 26) + d["b"])');
    expect(a.answer).toBe('36');
    expect(a.snippet).toContain('# prints: 36');
    expect((items[1]!.item as { options: string[] }).options).toContain('-4');
  });
});
