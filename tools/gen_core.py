"""Shared helpers for the question generator. Every code question is answered by REALLY running the code
(python3, node, bash, sqlite3), so the answer key can never be wrong."""
import json, random, subprocess, sys

LANGS = ['CSS', 'Cryptography', 'Deep Learning', 'HTML', 'JavaScript', 'Linux/Bash', 'Machine Learning', 'Networking',
         'Node.js', 'NumPy/Pandas', 'Python', 'Python for Security', 'React', 'SQL', 'TypeScript', 'Web Security']
PREFIX = {'CSS': 'css', 'Cryptography': 'crypto', 'Deep Learning': 'dl', 'HTML': 'html', 'JavaScript': 'js', 'Linux/Bash': 'bash',
          'Machine Learning': 'ml', 'Networking': 'net', 'Node.js': 'node', 'NumPy/Pandas': 'np', 'Python': 'py',
          'Python for Security': 'pysec', 'React': 'react', 'SQL': 'sql', 'TypeScript': 'ts', 'Web Security': 'websec'}

class Gen:
    def __init__(self, seed):
        self.seed = seed
        self.r = random.Random(seed)
        self.items = []
        self.seen = set()
        self.count = {}

    # ---- running real code ----
    def run(self, cmd, code, timeout=10):
        p = subprocess.run(cmd + [code], capture_output=True, text=True, timeout=timeout)
        if p.returncode != 0:
            raise RuntimeError(p.stderr[:200])
        return p.stdout.strip()

    def py(self, code): return self.run(['python3', '-c'], code)
    def node(self, code): return self.run(['node', '-e'], code)
    def bash(self, code): return self.run(['bash', '-c'], code)

    # ---- adding questions ----
    def add(self, lang, diff, prompt, correct, wrongs, hints, tip, snippet, slang, note=''):
        correct = str(correct)
        opts = []
        for w in wrongs:
            w = str(w)
            if w != correct and w not in opts and w.strip():
                opts.append(w)
        if len(opts) < 3 or len(correct) > 70 or any(len(o) > 70 for o in opts[:3]):
            return False
        key = (lang, prompt)
        if key in self.seen:
            return False
        self.seen.add(key)
        options = [correct] + opts[:3]
        self.r.shuffle(options)
        n = self.count.get(lang, 0) + 1
        self.count[lang] = n
        self.items.append({
            'external_id': f'gen{self.seed}-{PREFIX[lang]}-{n:03d}',
            'language': lang, 'difficulty': diff, 'prompt': prompt, 'options': options, 'answer': correct,
            'hints': hints[:3], 'concept_tip': tip, 'snippet': snippet, 'snippet_lang': slang, 'integration_note': note,
        })
        return True

    def code_q(self, lang, diff, runner, code, mutants, hints, tip, note='', slang='text', prompt='What does this print?', show=None):
        """Ask for the output of `code`; wrong options are the REAL outputs of slightly broken copies (mutants)."""
        try:
            out = runner(code)
            if not out or '\n' in out:
                return False
            wrongs = []
            for m in mutants:
                try:
                    o = runner(m)
                except Exception:
                    continue
                if o != out and '\n' not in o and o not in wrongs:
                    wrongs.append(o)
        except Exception:
            return False
        shown = show if show is not None else code
        cm = {'python': '#', 'bash': '#', 'javascript': '//', 'sql': '--'}.get(slang)
        snippet = code + (f'\n{cm} prints: {out}' if cm else '')
        return self.add(lang, diff, f'{prompt}\n\n{shown}', out, wrongs, hints, tip, snippet, slang, note)

    def fill(self, lang, quota, makers):
        """Call the maker functions round-robin until the language has `quota` questions (or we give up)."""
        tries = 0
        start = self.count.get(lang, 0)
        while self.count.get(lang, 0) - start < quota and tries < quota * 40:
            makers[tries % len(makers)]()
            tries += 1

    def pick(self, xs): return self.r.choice(xs)
    def int(self, a, b): return self.r.randint(a, b)
    def sample(self, xs, k): return self.r.sample(xs, k)

    def save(self, path):
        with open(path, 'w') as f:
            json.dump(self.items, f, ensure_ascii=False, indent=1)
