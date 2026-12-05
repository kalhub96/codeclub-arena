#!/usr/bin/env python3
"""Generates data/questions/generated.json  (run:  python3 tools/make_questions.py --seed 7)
Every code question is answered by really running the code, so answers cannot be wrong.
A different --seed gives different random numbers, words and option orders (a fresh set of questions)."""
import argparse, json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from gen_core import Gen
from gen_code import build
from gen_tables import build_tables
from export_template import export

ap = argparse.ArgumentParser()
ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'data', 'questions', 'generated.json'))
a = ap.parse_args()

g = Gen(a.seed)
build(g)
build_tables(g)
g.save(a.out)
txt = a.out.replace('.json', '-questions.txt')
export(g.items, txt)

import collections
c = collections.Counter(q['language'] for q in g.items)
print(f'{len(g.items)} questions written to {os.path.normpath(a.out)} and {os.path.normpath(txt)} (seed {a.seed})')
for k in sorted(c): print(f'  {k:22} {c[k]}')
