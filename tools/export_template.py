"""Writes the generated questions in the bot's /addquestion text format (one file, "---" between questions)."""
import json, re

KEY = re.compile(r'^(id|language|level|question|options|hint|tip|code|note|xp)\s*:\s*(.*)$', re.I)


def one(q):
    out = [f"id: {q['external_id']}", f"language: {q['language']}", f"level: {q['difficulty']}"]
    first, *rest = q['prompt'].split('\n')
    out.append(f'question: {first}')
    out.extend(rest)
    out.append('options:')
    for o in q['options']:
        out.append(('+ ' if o == q['answer'] else '- ') + o)
    for h in q['hints']:
        out.append(f'hint: {h}')
    if q['concept_tip']:
        out.append(f"tip: {q['concept_tip']}")
    out.append(f"code: {q['snippet_lang']}")
    code = q['snippet'].rstrip()
    if any(KEY.match(l) for l in code.split('\n')):  # keep the example intact if a line looks like a key
        out += ['```', code, '```']
    else:
        out.append(code)
    if q['integration_note']:
        out.append(f"note: {q['integration_note']}")
    return '\n'.join(out)


def export(items, path):
    with open(path, 'w') as f:
        f.write('\n---\n'.join(one(q) for q in items) + '\n')
