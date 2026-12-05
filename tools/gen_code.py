"""Questions whose answers are computed by running real code."""
import ipaddress, math, hashlib, base64, sqlite3

WORDS = ['python', 'server', 'network', 'banana', 'coding', 'secure', 'router', 'matrix', 'docker', 'github', 'kernel', 'socket']
NAMES = ['Abel', 'Sara', 'Dawit', 'Hana', 'Yonas', 'Meron', 'Kidus', 'Lily', 'Samuel', 'Ruth', 'Biniam', 'Tigist']


def build(g):
    # ------------------------------------------------------------------ Python
    def py_slice():
        w = g.pick(WORDS); a = g.int(0, 2); b = g.int(3, len(w)); st = g.pick([1, 1, 2])
        code = f'print("{w}"[{a}:{b}:{st}])'
        mut = [f'print("{w}"[{a}:{b+1}:{st}])', f'print("{w}"[{a+1}:{b}:{st}])', f'print("{w}"[{a}:{b-1}:{st}])', f'print("{w}"[::-1][{a}:{b}])']
        g.code_q('Python', 1, g.py, code, mut, ['Counting starts at 0.', 'The stop index is NOT included.', 'The third number is the step.'],
                 'Slicing text[start:stop:step] includes start and excludes stop.', 'Slices are used to cut IDs, prefixes and file extensions.', 'python')

    def py_listcomp():
        a = g.int(0, 3); b = g.int(7, 12); m = g.int(2, 3); k = g.int(2, 5)
        code = f'print([x * {k} for x in range({a}, {b}) if x % {m} == 0])'
        mut = [f'print([x * {k} for x in range({a}, {b}) if x % {m} == 1])', f'print([x * {k} for x in range({a}, {b+1}) if x % {m} == 0])',
               f'print([x + {k} for x in range({a}, {b}) if x % {m} == 0])', f'print([x * {k} for x in range({a+1}, {b}) if x % {m} == 0])']
        g.code_q('Python', 2, g.py, code, mut, ['range(a, b) stops before b.', 'Keep only the x that pass the if.', 'Then multiply each kept x.'],
                 'A list comprehension builds a list: [expression for item in items if condition].', 'Comprehensions replace short for-loops that fill a list.', 'python')

    def py_dict():
        keys = g.sample(['a', 'b', 'c', 'd', 'x', 'y'], 3); vals = [g.int(1, 9) for _ in keys]
        miss = g.pick(['z', 'q']); dflt = g.int(10, 99)
        d = '{' + ', '.join(f'"{k}": {v}' for k, v in zip(keys, vals)) + '}'
        code = f'd = {d}\nd["{keys[0]}"] += {g.int(1, 5)}\nprint(d.get("{miss}", {dflt}) + d["{keys[0]}"])'
        base = code
        mut = [code.replace('+ d[', '- d['), code.replace(f'{dflt})', '0)'), code.replace('+= ', '= '), code.replace('d.get("' + miss + '", ', 'len(d) + (')]
        g.code_q('Python', 2, g.py, code, mut, ['get returns the default when the key is missing.', 'Work out d first, then the print.'],
                 'dict.get(key, default) never crashes on a missing key; d[key] does.', 'Use .get() when reading optional fields from JSON.', 'python')

    def py_str():
        w = g.pick(WORDS); ch = g.pick(list(set(w)))
        code = f'w = "{w}"\nprint(w.upper().count("{ch.upper()}") + len(w))'
        mut = [code.replace('.upper()', ''), code.replace('+ len(w)', '- len(w)'), code.replace('+ len(w)', ''), code.replace('upper()', 'title()')]
        g.code_q('Python', 1, g.py, code, mut, ['upper() makes every letter a capital.', 'count() counts how many times a piece of text appears.'],
                 'String methods return a NEW string; they never change the original.', 'Normalising case with lower()/upper() is step one of comparing user input.', 'python')

    def py_math():
        a = g.int(20, 99); b = g.int(3, 9)
        code = f'print({a} // {b}, {a} % {b})'
        mut = [f'print({a} / {b:d}, {a} % {b})'.replace(f'{a} / {b}', f'{round(a / b, 2)}'), f'print({a} % {b}, {a} // {b})', f'print({a} // {b + 1}, {a} % {b + 1})', f'print({a} // {b}, {a} % {b + 1})']
        g.code_q('Python', 1, g.py, code, mut, ['// is whole-number division.', '% is the remainder.'],
                 'a // b is the whole part of the division, a % b is what is left over.', 'Modulo is how you check even/odd and wrap around lists.', 'python')

    def py_agg():
        xs = [g.int(1, 20) for _ in range(5)]
        code = f'n = {xs}\nprint(max(n) - min(n), sum(n) // len(n))'
        mut = [code.replace('max(n) - min(n)', 'max(n) + min(n)'), code.replace('// len(n)', '// 2'), code.replace('sum(n)', 'sum(n[1:])'), code.replace('max(n) - min(n)', 'len(n)')]
        g.code_q('Python', 1, g.py, code, mut, ['Find the biggest and smallest first.', 'Average here is sum divided by count, rounded down.'],
                 'max, min, sum and len work on any list of numbers.', 'Quick stats on a list are one-liners.', 'python')

    def py_sort():
        ws = g.sample(WORDS, 4); k = g.pick(['len', 'str.lower'])
        code = f'w = {ws}\nprint(sorted(w, key=len, reverse=True)[0], sorted(w)[-1])'
        mut = [code.replace('reverse=True', 'reverse=False'), code.replace('sorted(w)[-1]', 'sorted(w)[0]'), code.replace('[0], ', '[1], '), code.replace(', key=len', '')]
        g.code_q('Python', 2, g.py, code, mut, ['key=len sorts by length.', 'Plain sorted() sorts alphabetically.', 'Index -1 is the last item.'],
                 'sorted(items, key=..., reverse=...) returns a new sorted list.', 'The key function lets you sort records by any field.', 'python')

    def py_set():
        a = g.sample(range(1, 10), 5); b = g.sample(range(1, 10), 5); op = g.pick([('&', 'intersection'), ('|', 'union'), ('-', 'difference')])
        code = f'a = {set(a)}\nb = {set(b)}\nprint(sorted(a {op[0]} b))'
        mut = [code.replace(op[0], o) for o in ['&', '|', '-', '^'] if o != op[0]]
        g.code_q('Python', 2, g.py, code, mut, [f'{op[0]} is the set {op[1]}.', 'Sets ignore duplicates and order.'],
                 'Sets support & (both), | (either), - (only left) and ^ (exactly one).', 'Sets are the fastest way to find duplicates and overlaps.', 'python')

    def py_zip():
        a = g.sample(NAMES, 3); b = [g.int(50, 99) for _ in a]
        code = f'names = {a}\nscores = {b}\nbest = max(zip(scores, names))\nprint(best[1], len(names))'
        mut = [code.replace('best[1]', 'best[0]'), code.replace('max(', 'min('), code.replace('len(names)', 'len(best)'), code.replace('(scores, names)', '(names, scores)')]
        g.code_q('Python', 3, g.py, code, mut, ['zip pairs items from both lists.', 'max compares the first item of each pair first.', 'best[1] is the second item of the pair.'],
                 'zip walks several lists together; tuples compare element by element.', 'zip is how you join two parallel lists, like names and scores.', 'python')

    def py_fmt():
        x = round(g.r.uniform(1, 99), 3); n = g.int(1, 99); w = g.int(4, 6)
        code = f'x = {x}\nn = {n}\nprint(f"{{x:.2f}}|{{n:0{w}d}}")'
        mut = [code.replace('.2f', '.1f'), code.replace(f'0{w}d', f'{w}d'), code.replace('.2f', '.3f'), code.replace(f'0{w}d', f'0{w+1}d')]
        g.code_q('Python', 3, g.py, code, mut, ['.2f means 2 digits after the decimal point.', '05d pads with zeros to width 5.'],
                 'f-string format specs: {value:.2f} rounds decimals, {value:05d} pads with zeros.', 'Formatting makes reports and IDs look consistent.', 'python')

    def py_loop():
        n = g.int(5, 12); m = g.int(2, 4)
        code = f'total = 0\nfor i in range({n}):\n    if i % {m} == 0:\n        continue\n    total += i\nprint(total)'
        mut = [code.replace('continue', 'break'), code.replace(f'range({n})', f'range({n+1})'), code.replace('total += i', 'total += 1'), code.replace('== 0', '!= 0')]
        g.code_q('Python', 3, g.py, code, mut, ['continue skips the rest of this round.', 'Multiples of the number are skipped.', 'range(n) is 0 to n-1.'],
                 'continue jumps to the next loop round; break leaves the loop.', 'Skipping bad rows with continue keeps loops flat and readable.', 'python')

    def py_func():
        a = g.int(2, 9); b = g.int(2, 9)
        code = f'def f(x, y={b}):\n    return x * y + 1\n\nprint(f({a}), f({a}, 2))'
        mut = [code.replace('x * y + 1', 'x * y'), code.replace('y={b}'.replace('{b}', str(b)), 'y=1'), code.replace('print(f(', 'print(f(1+').replace(f'f(1+{a})', f'f({a+1})'), code.replace('x * y + 1', 'x + y + 1')]
        g.code_q('Python', 3, g.py, code, mut, ['y uses its default when not given.', 'Evaluate each call separately.'],
                 'A default value is used only when the caller leaves that argument out.', 'Defaults make functions easy to call in the common case.', 'python')

    def py_truth():
        items = g.sample(['[]', '"0"', '0', '""', '[0]', 'None', '" "', '{}'], 4)
        code = f'print([bool(x) for x in [{", ".join(items)}]].count(True))'
        mut = [code.replace('count(True)', 'count(False)'), code.replace('bool(x)', 'not x'), code.replace('.count(True)', '.index(True)') if False else code.replace('count(True)', '__len__()'), code.replace('[bool(x) for x in', '[type(x) is bool for x in')]
        g.code_q('Python', 1, g.py, code, mut, ['Empty things are False.', 'A string with any character, even "0", is True.'],
                 'Falsy values: 0, None, empty text, empty list/dict/set. Everything else is truthy.', 'if items: is the idiomatic empty check.', 'python')

    g.fill('Python', 40, [py_slice, py_listcomp, py_dict, py_str, py_math, py_agg, py_sort, py_set, py_zip, py_fmt, py_loop, py_func, py_truth])

    # ------------------------------------------------------------------ JavaScript
    def js_arr():
        xs = [g.int(1, 9) for _ in range(5)]; k = g.int(2, 4); t = g.int(5, 12)
        code = f'const n = {xs};\nconsole.log(n.map(x => x * {k}).filter(x => x > {t}).join("-"));'
        mut = [code.replace(f'> {t}', f'< {t}'), code.replace(f'x * {k}', f'x + {k}'), code.replace('.join("-")', '.length'), code.replace('.map(x => x * ' + str(k) + ')', '')]
        g.code_q('JavaScript', 2, g.node, code, mut, ['map runs first, then filter.', 'join glues the numbers with a dash.'],
                 'map transforms every item, filter keeps some, join turns an array into text.', 'Chained array methods replace most hand-written loops.', 'javascript')

    def js_reduce():
        xs = [g.int(1, 9) for _ in range(4)]
        code = f'const n = {xs};\nconsole.log(n.reduce((a, b) => a * 2 + b, 0));'
        mut = [code.replace('a * 2 + b', 'a + b'), code.replace(', 0)', ', 1)'), code.replace('a * 2 + b', 'a + b * 2'), code.replace('n.reduce', 'n.reverse().reduce')]
        g.code_q('JavaScript', 3, g.node, code, mut, ['a is the running total, starting at the last argument.', 'Go item by item.', 'new total = total * 2 + item.'],
                 'reduce folds an array into one value using a running total.', 'reduce builds sums, groupings and lookup objects.', 'javascript')

    def js_str():
        w = g.pick(WORDS); a = g.int(1, 2); b = g.int(3, 5)
        code = f'console.log("{w}".slice({a}, {b}).toUpperCase() + "{w}".length);'
        mut = [code.replace(f'slice({a}, {b})', f'slice({a}, {b+1})'), code.replace(f'slice({a}, {b})', f'slice({a-1}, {b})'), code.replace('.toUpperCase()', ''), code.replace('.length', '.length - 1')]
        g.code_q('JavaScript', 1, g.node, code, mut, ['slice(start, end) excludes end.', 'Text + number becomes text.'],
                 'slice(start, end) copies characters from start up to, but not including, end.', 'String slicing trims prefixes, tokens and file names.', 'javascript')

    def js_coerce():
        a = g.int(1, 9); b = g.int(1, 9)
        code = f'console.log("{a}" + {b}, "{a}" * {b}, "{a}" - {b});'
        mut = [code.replace('"' + str(a) + '" +', str(a) + ' +'), code.replace(f'"{a}" * {b}', f'"{a}" + "{b}"'), code.replace(f'"{a}" - {b}', f'"{a}" + {b}'), code.replace('"' + str(a) + '" * ', f'"{a}" - ')]
        g.code_q('JavaScript', 2, g.node, code, mut, ['+ with a string joins text.', '* and - turn text into numbers.'],
                 'With a string, + concatenates; -, * and / convert both sides to numbers.', 'Unexpected "55" instead of 10 is a classic form-input bug.', 'javascript')

    def js_sort():
        xs = g.sample([1, 2, 10, 25, 3, 100, 9], 5)
        code = f'console.log([{", ".join(map(str, xs))}].sort().join(","));'
        mut = [code.replace('.sort()', '.sort((a, b) => a - b)'), code.replace('.sort()', '.sort((a, b) => b - a)'), code.replace('.sort().join(",")', '.reverse().join(",")'), code.replace('.sort()', '.sort().reverse()')]
        g.code_q('JavaScript', 3, g.node, code, mut, ['Default sort compares values as TEXT.', '"10" comes before "9" alphabetically.'],
                 'Array.sort() without a compare function sorts as strings. Use (a, b) => a - b for numbers.', 'Forgetting the compare function is a famous bug when sorting prices or scores.', 'javascript')

    def js_obj():
        k = g.sample(['a', 'b', 'c', 'd'], 3); v = [g.int(1, 9) for _ in k]
        o = '{' + ', '.join(f'{a}: {b}' for a, b in zip(k, v)) + '}'
        code = f'const o = {o};\nconst {{ {k[0]}, ...rest }} = o;\nconsole.log({k[0]} + Object.keys(rest).length, o?.zz?.y ?? "none");'
        mut = [code.replace('+ Object', '- Object'), code.replace('"none"', '"x"'), code.replace('Object.keys(rest).length', 'Object.keys(o).length'), code.replace('o?.zz?.y ?? "none"', 'rest.' + k[1])]
        g.code_q('JavaScript', 3, g.node, code, mut, ['rest holds the remaining properties.', '?. stops safely when something is missing; ?? gives a fallback.'],
                 'Destructuring pulls values out; ?. avoids crashes; ?? supplies a default for null/undefined.', 'These three features make API-response code short and safe.', 'javascript')

    def js_typeof():
        vals = g.sample(['null', 'undefined', '[]', '{}', '"5"', '5', 'NaN', 'function(){}'], 3)
        code = f'console.log({", ".join(f"typeof {v}" for v in vals)});'
        mut = [code.replace('typeof ', 'Array.isArray(', 1) + ')' if False else code.replace('typeof', 'String', 1), code.replace(vals[0], vals[1]) if vals[0] != vals[1] else code, code.replace(f'typeof {vals[2]}', 'typeof undefined'), code.replace(f'typeof {vals[1]}', 'typeof null')]
        g.code_q('JavaScript', 2, g.node, code, mut, ['typeof null is a famous oddity.', 'Arrays and objects are both "object".'],
                 'typeof returns a string: number, string, boolean, undefined, function, object (also for null and arrays).', 'Use Array.isArray() to tell arrays from plain objects.', 'javascript')

    def js_closure():
        a = g.int(1, 5); b = g.int(1, 5); n = g.int(2, 4)
        code = f'const make = () => {{ let c = {a}; return () => (c += {b}); }};\nconst f = make();\nlet r;\nfor (let i = 0; i < {n}; i++) r = f();\nconsole.log(r);'
        mut = [code.replace('(c += ', '(c + '), code.replace(f'i < {n}', f'i < {n+1}'), code.replace(f'let c = {a}', 'let c = 0'), code.replace(f'+= {b}', f'+= {b+1}')]
        g.code_q('JavaScript', 3, g.node, code, mut, ['The inner function remembers c between calls.', 'Count how many times f() runs.'],
                 'A closure keeps access to the variables of the function it was created in.', 'Closures power counters, private state and callbacks.', 'javascript')

    def js_parse():
        a = g.int(10, 99)
        code = f'console.log(parseInt("{a}px") + 1, Number("{a}px"), Number(""), [..."abc"].reverse().join(""));'
        mut = [code.replace('parseInt', 'Number'), code.replace('Number(""), ', 'Number(" "), ') if False else code.replace('+ 1', '+ "1"'), code.replace('.reverse()', ''), code.replace('Number("")', 'Number("0")')]
        g.code_q('JavaScript', 2, g.node, code, mut, ['parseInt stops at the first non-digit.', 'Number() of text with letters is NaN.', 'Number("") is 0.'],
                 'parseInt reads leading digits; Number() is strict and gives NaN for mixed text.', 'Parsing CSS sizes like "12px" is a common use of parseInt.', 'javascript')

    def js_async():
        words = g.sample(['A', 'B', 'C', 'D'], 3)
        code = (f'const out = [];\nsetTimeout(() => out.push("{words[0]}"), 0);\nPromise.resolve().then(() => out.push("{words[1]}"));\nout.push("{words[2]}");\n'
                f'setTimeout(() => console.log(out.join("")), 10);')
        mut = [code.replace(f'out.push("{words[0]}"), 0', f'out.push("{words[0]}"), 5').replace('.then(', '.then(') if False else code.replace('Promise.resolve().then(', 'setTimeout(', 1).replace(f'out.push("{words[1]}"));', f'out.push("{words[1]}"), 0);'),
               code.replace('out.push("' + words[2] + '");', ''), code.replace('setTimeout(() => out.push("' + words[0] + '"), 0);', 'out.push("' + words[0] + '");'),
               code.replace('Promise.resolve().then(() => out.push("' + words[1] + '"));', 'out.push("' + words[1] + '");')]
        g.code_q('JavaScript', 4, g.node, code, mut, ['Normal code runs first.', 'Promise callbacks run before timers.', 'Timers run last, in order.'],
                 'Event loop order: synchronous code, then microtasks (promises), then timers.', 'This order explains many "why did it run later" bugs.', 'javascript')

    g.fill('JavaScript', 38, [js_arr, js_reduce, js_str, js_coerce, js_sort, js_obj, js_typeof, js_closure, js_parse, js_async])

    # ------------------------------------------------------------------ Node.js
    def node_path():
        d = g.pick(['/home/app', '/var/www', 'src/utils']); f = g.pick(['index', 'server', 'config', 'main']); e = g.pick(['js', 'ts', 'json'])
        fn = g.pick(['basename', 'extname', 'dirname'])
        code = f'const path = require("path");\nconsole.log(path.{fn}("{d}/{f}.{e}"));'
        mut = [code.replace(fn, x) for x in ['basename', 'extname', 'dirname'] if x != fn] + [code.replace(f'"{d}/{f}.{e}"', f'"{d}/{f}.{e}", ".{e}"').replace(fn, 'basename')]
        g.code_q('Node.js', 1, g.node, code, mut, ['basename = last part, extname = ending, dirname = folder.'],
                 'The path module splits and joins file paths in a way that works on every operating system.', 'Never build paths with + and slashes; use path.join.', 'javascript')

    def node_buf():
        w = g.pick(['hi', 'ok', 'abc', 'node', 'dev']); enc = g.pick(['hex', 'base64'])
        code = f'console.log(Buffer.from("{w}").toString("{enc}"));'
        mut = [code.replace(enc, 'base64' if enc == 'hex' else 'hex'), code.replace(f'"{w}"', f'"{w.upper()}"'), code.replace(f'.toString("{enc}")', '.length.toString()'), code.replace(f'"{w}"', f'"{w}x"')]
        g.code_q('Node.js', 3, g.node, code, mut, ['Each letter is one byte.', 'hex writes each byte as 2 hex digits (a=61).'],
                 'Buffer holds raw bytes; toString("hex") or ("base64") re-encodes them as text.', 'Buffers appear in file, network and crypto APIs.', 'javascript')

    def node_json():
        a = g.int(1, 9); b = g.int(1, 9)
        code = f'const o = JSON.parse(\'{{"a":{a},"b":[{b},{b+1}]}}\');\nconsole.log(o.a + o.b[1], JSON.stringify(o.b));'
        mut = [code.replace('o.b[1]', 'o.b[0]'), code.replace('o.a +', 'o.a -'), code.replace('JSON.stringify(o.b)', 'o.b.length'), code.replace('o.b[1]', 'o.b.length')]
        g.code_q('Node.js', 2, g.node, code, mut, ['parse turns JSON text into an object.', 'stringify turns it back into text.'],
                 'JSON.parse reads JSON text; JSON.stringify writes it.', 'Every REST API call in Node speaks JSON.', 'javascript')

    def node_url():
        h = g.pick(['club.dev', 'arena.app', 'a.com']); q = g.int(1, 99); p = g.pick(['page', 'id', 'n'])
        code = f'const u = new URL("https://{h}/x/y?{p}={q}&z=1");\nconsole.log(u.hostname, u.pathname, u.searchParams.get("{p}"));'
        mut = [code.replace('u.hostname', 'u.host + "!"'), code.replace('u.pathname', 'u.search'), code.replace(f'get("{p}")', 'get("z")'), code.replace('u.hostname, ', '')]
        g.code_q('Node.js', 2, g.node, code, mut, ['hostname is just the domain.', 'pathname starts at the first slash.', 'searchParams.get reads one query value.'],
                 'The URL class splits an address into host, path and query parts.', 'Use URL instead of regex to read links.', 'javascript')

    def node_hash():
        alg = g.pick(['md5', 'sha1', 'sha256', 'sha512']); w = g.pick(['abc', 'club', 'secret'])
        code = f'const c = require("crypto");\nconsole.log(c.createHash("{alg}").update("{w}").digest("hex").length);'
        mut = [code.replace(alg, a2) for a2 in ['md5', 'sha1', 'sha256', 'sha512'] if a2 != alg] + [code.replace('"hex"', '"base64"')]
        g.code_q('Node.js', 3, g.node, code, mut, ['The length does not depend on the input text.', 'Each hex digit is 4 bits.'],
                 'A hash has a fixed size: MD5 128 bits, SHA-1 160, SHA-256 256, SHA-512 512 (hex length = bits / 4).', 'Use SHA-256 or better; never MD5 for security.', 'javascript')

    def node_loop():
        a = g.pick(['A', 'B', 'C'])
        code = (f'const out = [];\nsetTimeout(() => out.push("T"), 0);\nPromise.resolve().then(() => out.push("P"));\nprocess.nextTick(() => out.push("N"));\nout.push("{a}");\n'
                f'setTimeout(() => console.log(out.join("")), 20);')
        mut = [code.replace('process.nextTick(() => out.push("N"));', 'out.push("N");'), code.replace('out.push("' + a + '");', ''),
               code.replace('Promise.resolve().then(() => out.push("P"));', 'out.push("P");'), code.replace('setTimeout(() => out.push("T"), 0);', 'out.push("T");'),
               code.replace('process.nextTick(() => out.push("N"));', 'Promise.resolve().then(() => out.push("N"));')]
        g.code_q('Node.js', 4, g.node, code, mut, ['Normal code runs first.', 'process.nextTick runs before promise callbacks.', 'Timers run last.'],
                 'Node runs: main code, then process.nextTick, then promise callbacks, then timers.', 'Knowing the order helps debug "why did my callback run late".', 'javascript')

    g.fill('Node.js', 24, [node_path, node_buf, node_json, node_url, node_hash, node_loop])

    # ------------------------------------------------------------------ Linux/Bash
    def b_math():
        a = g.int(2, 9); b = g.int(2, 9); c = g.int(1, 20)
        code = f'echo $(( {a} * {b} + {c} ))'
        mut = [f'echo $(( {a} + {b} * {c} ))', f'echo $(( {a} * ({b} + {c}) ))', f'echo $(( {a} * {b} - {c} ))', f'echo $(( {a} * {b} ))']
        g.code_q('Linux/Bash', 1, g.bash, code, mut, ['$(( )) does integer maths.', '* happens before +.'],
                 '$(( expression )) calculates whole numbers inside a shell.', 'Handy for loops and counters in scripts.', 'bash')

    def b_tr():
        w = g.pick(WORDS)
        op = g.pick([('tr a-z A-Z', 'upper'), ('rev', 'rev'), ('wc -c', 'count'), ('cut -c2-4', 'cut')])
        code = f'echo "{w}" | {op[0]}'
        mut = [f'echo "{w}" | {o}' for o in ['tr a-z A-Z', 'rev', 'wc -c', 'cut -c2-4', 'cut -c1-3', 'head -c 2'] if o != op[0]]
        g.code_q('Linux/Bash', 2, g.bash, code, mut, ['The pipe | sends output to the next command.', 'wc -c counts characters INCLUDING the newline.'],
                 'A pipe connects the output of one command to the input of the next.', 'Pipelines are the heart of shell scripting.', 'bash')

    def b_cut():
        a, b, c = g.sample(NAMES, 3); f = g.int(1, 3); d = g.pick([',', ':', ';'])
        code = f'echo "{a}{d}{b}{d}{c}" | cut -d"{d}" -f{f}'
        mut = [code.replace(f'-f{f}', f'-f{x}') for x in [1, 2, 3] if x != f] + [f'echo "{a}{d}{b}{d}{c}" | wc -w']
        g.code_q('Linux/Bash', 2, g.bash, code, mut, ['-d sets the separator.', '-f picks the field number (starting at 1).'],
                 'cut -d SEP -f N prints the Nth field of delimited text.', 'Great for CSV and /etc/passwd style files.', 'bash')

    def b_var():
        w = g.pick(WORDS); a = g.int(1, 2); l = g.int(2, 3)
        code = f'x={w}\necho ${{x:{a}:{l}}} ${{#x}}'
        mut = [code.replace(f':{a}:{l}', f':{a-1}:{l}'), code.replace(f':{a}:{l}', f':{a}:{l+1}'), code.replace('${#x}', '$x'), code.replace('${#x}', '${#x}0') if False else code.replace('${#x}', str(len(w) + 1))]
        g.code_q('Linux/Bash', 3, g.bash, code, mut, ['${x:start:length} cuts a piece.', '${#x} is the length.'],
                 '${var:start:len} slices text and ${#var} gives its length, with no extra commands.', 'Parameter expansion avoids slow external tools in scripts.', 'bash')

    def b_seq():
        a = g.int(1, 5); b = g.int(a + 3, a + 8); st = g.pick([1, 2, 3])
        code = f'seq -s" " {a} {st} {b} | wc -w'
        mut = [code.replace(f'{a} {st} {b}', f'{a} {b}'), code.replace(f'{a} {st} {b}', f'{a} {st + 1} {b}'), code.replace('wc -w', 'wc -c'), code.replace(f'{b}', f'{b+st}')]
        g.code_q('Linux/Bash', 3, g.bash, code, mut, ['seq FIRST STEP LAST counts up in steps.', 'wc -w counts words.'],
                 'seq FIRST INCREMENT LAST prints a number sequence.', 'seq is perfect for loops: for i in $(seq 1 10).', 'bash')

    def b_perm():
        digits = ''.join(str(g.pick([0, 4, 5, 6, 7])) for _ in range(3))
        code = f'cd $(mktemp -d); touch f; chmod {digits} f; stat -c %A f'
        mut = [code.replace(digits, ''.join(str((int(c) + 1) % 8) for c in digits)), code.replace(digits, digits[::-1]), code.replace(digits, '7' + digits[1:]), code.replace(digits, digits[0] + '4' + digits[2])]
        g.code_q('Linux/Bash', 3, g.bash, code, mut, ['4 = read, 2 = write, 1 = execute; add them.', 'Order: owner, group, others.', 'The first dash is the file type.'],
                 'chmod numbers add r=4, w=2, x=1 for owner, group and others.', 'chmod 755 for scripts, 644 for files, 600 for secrets.', 'bash',
                 prompt='What does the last command print for the permissions of f?')

    def b_wc():
        ws = g.sample(WORDS, g.int(3, 6))
        code = f'printf "%s\\n" {" ".join(ws)} | grep -c "e"'
        mut = [code.replace('-c "e"', '-vc "e"'), code.replace('grep -c "e"', 'wc -l'), code.replace('"e"', '"o"'), code.replace('grep -c "e"', 'head -n 2 | wc -l')]
        g.code_q('Linux/Bash', 2, g.bash, code, mut, ['grep -c counts matching lines.', 'printf prints one word per line here.'],
                 'grep PATTERN prints matching lines; -c counts them, -v inverts the match.', 'grep -c is a quick way to count errors in a log.', 'bash')

    g.fill('Linux/Bash', 34, [b_math, b_tr, b_cut, b_var, b_seq, b_perm, b_wc])

    # ------------------------------------------------------------------ SQL
    def sql_q():
        n = g.int(5, 7); names = g.sample(NAMES, n)
        rows = [(i + 1, names[i], g.pick([2017, 2018, 2019]), g.int(40, 99)) for i in range(n)]
        setup = 'CREATE TABLE students(id INT, name TEXT, batch INT, score INT);\n' + '\n'.join(f"INSERT INTO students VALUES({a}, '{b}', {c}, {d});" for a, b, c, d in rows)
        batch = g.pick([2017, 2018, 2019]); t = g.int(55, 85)
        kinds = [
            (f'SELECT COUNT(*) FROM students WHERE score > {t};', [f'SELECT COUNT(*) FROM students WHERE score >= {t};', f'SELECT COUNT(*) FROM students WHERE score < {t};', f'SELECT COUNT(*) FROM students WHERE batch = {batch};', 'SELECT COUNT(*) FROM students;'], 1),
            (f'SELECT MAX(score) FROM students WHERE batch = {batch};', [f'SELECT MIN(score) FROM students WHERE batch = {batch};', 'SELECT MAX(score) FROM students;', f'SELECT SUM(score) FROM students WHERE batch = {batch};', f'SELECT COUNT(*) FROM students WHERE batch = {batch};'], 1),
            ('SELECT name FROM students ORDER BY score DESC LIMIT 1;', ['SELECT name FROM students ORDER BY score ASC LIMIT 1;', 'SELECT name FROM students ORDER BY name LIMIT 1;', 'SELECT name FROM students ORDER BY id DESC LIMIT 1;', 'SELECT name FROM students ORDER BY score DESC LIMIT 1 OFFSET 1;'], 2),
            (f'SELECT SUM(score) FROM students WHERE batch = {batch};', [f'SELECT AVG(score) FROM students WHERE batch = {batch};', 'SELECT SUM(score) FROM students;', f'SELECT MAX(score) FROM students WHERE batch = {batch};', f'SELECT SUM(score) FROM students WHERE batch <> {batch};'], 2),
            ('SELECT COUNT(DISTINCT batch) FROM students;', ['SELECT COUNT(batch) FROM students;', 'SELECT COUNT(*) FROM students;', 'SELECT MAX(batch) - MIN(batch) FROM students;', 'SELECT COUNT(DISTINCT score) FROM students;'], 2),
            (f'SELECT name FROM students WHERE batch = {batch} ORDER BY name LIMIT 1;', [f'SELECT name FROM students WHERE batch = {batch} ORDER BY name DESC LIMIT 1;', 'SELECT name FROM students ORDER BY name LIMIT 1;', f'SELECT name FROM students WHERE batch <> {batch} ORDER BY name LIMIT 1;', f'SELECT name FROM students WHERE batch = {batch} ORDER BY score LIMIT 1;'], 2),
            (f'SELECT batch FROM students GROUP BY batch HAVING COUNT(*) >= 2 ORDER BY batch LIMIT 1;', ['SELECT batch FROM students GROUP BY batch HAVING COUNT(*) >= 2 ORDER BY batch DESC LIMIT 1;', 'SELECT batch FROM students GROUP BY batch ORDER BY batch LIMIT 1;', 'SELECT batch FROM students GROUP BY batch HAVING COUNT(*) = 1 ORDER BY batch LIMIT 1;', 'SELECT COUNT(*) FROM students GROUP BY batch ORDER BY batch LIMIT 1;'], 3),
            (f'SELECT ROUND(AVG(score)) FROM students WHERE batch = {batch};', [f'SELECT MIN(score) FROM students WHERE batch = {batch};', 'SELECT ROUND(AVG(score)) FROM students;', f'SELECT MAX(score) FROM students WHERE batch = {batch};', f'SELECT COUNT(*) FROM students WHERE batch = {batch};'], 3),
        ]
        q, muts, diff = g.pick(kinds)
        def run(sqltext):
            con = sqlite3.connect(':memory:')
            con.executescript(setup)
            r = con.execute(sqltext).fetchall()
            con.close()
            if len(r) != 1 or len(r[0]) != 1 or r[0][0] is None:
                raise ValueError('need single value')
            return str(r[0][0])
        table = '\n'.join(f'{a} | {b} | {c} | {d}' for a, b, c, d in rows)
        prompt_data = f'Table students (id | name | batch | score):\n{table}'
        try:
            out = run(q)
            wrongs = []
            for m in muts:
                try:
                    o = run(m)
                    if o != out and o not in wrongs: wrongs.append(o)
                except Exception: pass
        except Exception:
            return
        g.add('SQL', diff, f'{prompt_data}\n\nWhat does this query return?\n{q}', out, wrongs,
              ['Mark the rows that pass the WHERE first.', 'Then apply the function (COUNT, MAX, SUM...).', 'ORDER BY and LIMIT pick which row is first.'],
              'WHERE filters rows, GROUP BY makes groups, aggregates (COUNT, SUM, MAX, AVG) summarise them, ORDER BY sorts and LIMIT cuts.',
              setup + '\n\n' + q + f'\n-- returns: {out}', 'sql', 'Always run a new query on a small sample before trusting it on real data.')

    g.fill('SQL', 36, [sql_q])

    # ------------------------------------------------------------------ NumPy / Pandas
    def np_basic():
        xs = [g.int(1, 9) for _ in range(6)]; op = g.pick(['sum()', 'mean()', 'max()', 'argmax()', 'min()'])
        code = f'import numpy as np\na = np.array({xs})\nprint(a.{op})'
        ops = ['sum()', 'mean()', 'max()', 'argmax()', 'min()', 'argmin()', 'prod()']
        mut = [code.replace(op, o) for o in ops if o != op]
        g.code_q('NumPy/Pandas', 1, g.py, code, mut, ['Look at the method name carefully.', 'argmax returns a POSITION, not the value.'],
                 'NumPy arrays have fast methods: sum, mean, max, min, argmax (position of the max).', 'These replace Python loops over large data.', 'python')

    def np_shape():
        r_ = g.pick([2, 3, 4]); c = g.pick([2, 3, 4]); n = r_ * c
        code = f'import numpy as np\na = np.arange({n}).reshape({r_}, {c})\nprint(a.shape, a[1, 1], a.sum(axis=0)[0])'
        mut = [code.replace('a[1, 1]', 'a[1, 0]'), code.replace('axis=0', 'axis=1'), code.replace(f'reshape({r_}, {c})', f'reshape({c}, {r_})'), code.replace('a[1, 1]', 'a[0, 1]')]
        g.code_q('NumPy/Pandas', 3, g.py, code, mut, ['reshape(rows, cols) rearranges the same numbers.', 'a[row, col] picks one cell.', 'axis=0 sums down each column.'],
                 'reshape changes the shape, indexing is [row, col], axis=0 works down the rows (per column).', 'Images and tables are 2-D arrays.', 'python')

    def np_slice():
        n = g.int(8, 12); a = g.int(0, 3); b = g.int(4, 7); st = g.pick([1, 2])
        code = f'import numpy as np\na = np.arange({n}) * 2\nprint(a[{a}:{b}:{st}].tolist())'
        mut = [code.replace(f'{a}:{b}:{st}', f'{a}:{b+1}:{st}'), code.replace(f'{a}:{b}:{st}', f'{a+1}:{b}:{st}'), code.replace('* 2', '+ 2'), code.replace(f'{a}:{b}:{st}', f'{a}:{b}:{st+1}')]
        g.code_q('NumPy/Pandas', 2, g.py, code, mut, ['arange(n) is 0..n-1, then doubled.', 'Slices work like Python lists.'],
                 'NumPy slicing is a[start:stop:step], just like lists, but it is a fast view.', 'Slicing selects windows of data without copying.', 'python')

    def np_bool():
        xs = [g.int(1, 20) for _ in range(7)]; t = g.int(5, 15)
        code = f'import numpy as np\na = np.array({xs})\nprint((a > {t}).sum(), a[a > {t}].mean().round(1))'
        mut = [code.replace(f'> {t}', f'>= {t}'), code.replace(f'> {t}', f'< {t}'), code.replace('.mean()', '.max()'), code.replace('(a > ' + str(t) + ').sum()', 'len(a)')]
        g.code_q('NumPy/Pandas', 3, g.py, code, mut, ['a > t gives True/False per item; True counts as 1.', 'a[mask] keeps only the True items.'],
                 'Boolean masks select items; summing a mask counts the True values.', 'Masks are how you filter data without loops.', 'python')

    def np_bcast():
        a = [g.int(1, 5) for _ in range(3)]; k = g.int(2, 5)
        code = f'import numpy as np\na = np.array({a})\nprint((a * {k} + a).tolist())'
        mut = [code.replace(f'* {k}', f'+ {k}'), code.replace('+ a)', ')'), code.replace('a * ', 'a ** '), code.replace(f'* {k} + a', f'* {k} - a')]
        g.code_q('NumPy/Pandas', 2, g.py, code, mut, ['The number is applied to every item.', 'Then add the original array item by item.'],
                 'Broadcasting applies an operation to every element, no loop needed.', 'This is why NumPy code is short and fast.', 'python')

    def pd_basic():
        names = g.sample(NAMES, 5); teams = [g.pick(['A', 'B']) for _ in names]; sc = [g.int(40, 99) for _ in names]
        base = f'import pandas as pd\ndf = pd.DataFrame({{"name": {names}, "team": {teams}, "score": {sc}}})\n'
        t = g.int(50, 80); tm = g.pick(['A', 'B'])
        kinds = [
            (f'print(len(df[df.score > {t}]))', [f'print(len(df[df.score >= {t}]))', f'print(len(df[df.score < {t}]))', 'print(len(df))', f'print(df.score.sum())'], 1),
            (f'print(df[df.team == "{tm}"].score.sum())', [f'print(df[df.team != "{tm}"].score.sum())', 'print(df.score.sum())', f'print(df[df.team == "{tm}"].score.mean())', f'print(len(df[df.team == "{tm}"]))'], 2),
            ('print(df.sort_values("score").iloc[0]["name"])', ['print(df.sort_values("score").iloc[-1]["name"])', 'print(df.iloc[0]["name"])', 'print(df.sort_values("name").iloc[0]["name"])', 'print(df.sort_values("score").iloc[1]["name"])'], 2),
            ('print(df.groupby("team").score.max().max())', ['print(df.groupby("team").score.min().min())', 'print(df.score.max() + 1)', 'print(df.groupby("team").score.sum().max())', 'print(df.groupby("team").score.count().max())'], 3),
            ('print(df.shape[0] * df.shape[1])', ['print(df.shape[0])', 'print(df.shape[1])', 'print(df.shape[0] + df.shape[1])', 'print(df.size + 1)'], 2),
            ('print(df.team.value_counts().idxmax())', ['print(df.team.value_counts().idxmin())', 'print(df.team.value_counts().max())', 'print(df.team.nunique())', 'print(df.team.iloc[0])'], 3),
        ]
        code_tail, muts, diff = g.pick(kinds)
        g.code_q('NumPy/Pandas', diff, g.py, base + code_tail, [base + m for m in muts],
                 ['Build the table in your head first.', 'Filter, group or sort step by step.'],
                 'A pandas DataFrame is a table: filter with df[condition], group with groupby, sort with sort_values.', 'Pandas is the everyday tool for cleaning and summarising data.', 'python')

    g.fill('NumPy/Pandas', 38, [np_basic, np_shape, np_slice, np_bool, np_bcast, pd_basic, pd_basic])

    # ------------------------------------------------------------------ Networking (computed)
    def net_hosts():
        p = g.int(20, 30); base = f'{g.pick([10, 172, 192])}.{g.int(0, 31)}.{g.int(0, 255)}.0'
        net = ipaddress.ip_network(f'{base}/{p}', strict=False)
        usable = net.num_addresses - 2
        g.add('Networking', 2, f'How many usable host addresses does the network {net} have?', usable, [net.num_addresses, usable * 2 + 2, usable - 2, max(usable // 2, 1)] ,
              ['Total addresses = 2^(32 - prefix).', 'Subtract the network and broadcast addresses.'],
              'Usable hosts = 2^(32 - prefix) - 2 (one address is the network, one the broadcast).', f'import ipaddress\nn = ipaddress.ip_network("{net}")\nprint(n.num_addresses - 2)  # {usable}', 'python', 'Subnet planning decides how many devices fit in each VLAN.')

    def net_mask():
        p = g.int(8, 30); m = str(ipaddress.ip_network(f'0.0.0.0/{p}').netmask)
        wr = [str(ipaddress.ip_network(f'0.0.0.0/{x}').netmask) for x in [p - 1, p + 1, p - 2, p + 2] if 0 < x < 32]
        g.add('Networking', 2, f'What is the subnet mask for a /{p} network?', m, wr, ['The prefix counts the 1 bits.', '/8 = 255.0.0.0, /16 = 255.255.0.0, /24 = 255.255.255.0.'],
              'A /N mask has N one-bits followed by zeros, written as four decimal numbers.', f'import ipaddress\nprint(ipaddress.ip_network("0.0.0.0/{p}").netmask)  # {m}', 'python', 'CIDR notation is shorter than writing masks.')

    def net_bcast():
        p = g.int(24, 29); ip = f'192.168.{g.int(0, 9)}.{g.int(1, 254)}'
        n = ipaddress.ip_network(f'{ip}/{p}', strict=False)
        what = g.pick(['network', 'broadcast'])
        ans = str(n.network_address if what == 'network' else n.broadcast_address)
        wr = [str(n.network_address if what == 'broadcast' else n.broadcast_address), str(n.network_address + 1), str(n.broadcast_address - 1), ip]
        g.add('Networking', 3, f'For the host {ip}/{p}, what is the {what} address?', ans, wr, ['Find the block size: 256 - last mask octet.', 'Network = start of the block, broadcast = end of the block.'],
              'Network address = all host bits 0; broadcast address = all host bits 1.', f'import ipaddress\nn = ipaddress.ip_network("{ip}/{p}", strict=False)\nprint(n.{"network_address" if what == "network" else "broadcast_address"})  # {ans}', 'python', 'Broadcast addresses are never assigned to a device.')

    def net_same():
        p = g.int(24, 28); a = ipaddress.ip_address(f'10.0.0.{g.int(1, 250)}'); b = ipaddress.ip_address(f'10.0.0.{g.int(1, 250)}')
        n = ipaddress.ip_network(f'{a}/{p}', strict=False)
        ans = 'Yes' if b in n else 'No'
        g.add('Networking', 3, f'Are {a} and {b} in the same /{p} subnet?', ans, ['No' if ans == 'Yes' else 'Yes', 'Only if the gateway is the same', 'Only on Wi-Fi'], ['Compute the block that contains the first address.', 'Is the second address inside that block?'],
              'Two hosts share a subnet when the network bits (the prefix) are equal.', f'import ipaddress\nn = ipaddress.ip_network("{a}/{p}", strict=False)\nprint(ipaddress.ip_address("{b}") in n)', 'python', 'Hosts in different subnets need a router to talk.')

    def net_bin():
        v = g.int(1, 255)
        g.add('Networking', 1, f'Which binary number is the IP octet {v}?', format(v, '08b'), [format(v ^ (1 << g.int(0, 7)), '08b'), format((v + 1) % 256, '08b'), format((v - 1) % 256, '08b'), format(v ^ 0xFF, '08b')],
              ['8 bits: 128 64 32 16 8 4 2 1.', 'Subtract the biggest place values that fit.'], 'An IPv4 octet is 8 bits, so it ranges from 0 to 255.', f'print(format({v}, "08b"))  # {format(v, "08b")}', 'python', 'Subnet masks make sense once you see the bits.')

    PORTS = [(22, 'SSH'), (25, 'SMTP'), (53, 'DNS'), (80, 'HTTP'), (110, 'POP3'), (143, 'IMAP'), (443, 'HTTPS'), (3306, 'MySQL'), (5432, 'PostgreSQL'), (3389, 'RDP'), (21, 'FTP'), (23, 'Telnet'), (123, 'NTP'), (67, 'DHCP server'), (161, 'SNMP'), (6379, 'Redis')]
    def net_port():
        (p, s) = g.pick(PORTS); others = [x for x in PORTS if x[0] != p]
        if g.r.random() < 0.5:
            g.add('Networking', 1, f'Which service normally listens on port {p}?', s, [x[1] for x in g.sample(others, 3)], ['Well-known ports are below 1024.', 'Think about what the service is used for.'],
                  'Standard ports let clients find services without asking.', f'import socket\nprint(socket.getservbyport({p}))' if p < 1024 else f'# port {p} = {s}', 'python' if p < 1024 else 'text', 'Firewall rules are written in ports.')
        else:
            g.add('Networking', 1, f'What is the default port of {s}?', p, [x[0] for x in g.sample(others, 3)], ['Learn the common ports by heart.', 'Web traffic uses 80 and 443.'],
                  'Standard ports let clients find services without asking.', f'# {s} listens on port {p} by default', 'text', 'Firewall rules are written in ports.')

    g.fill('Networking', 30, [net_hosts, net_mask, net_bcast, net_same, net_bin, net_port, net_port])

    # ------------------------------------------------------------------ Cryptography (computed)
    def cr_caesar():
        w = g.pick(['HELLO', 'CYBER', 'LOCK', 'SECRET', 'PACKET', 'ROUTER']); k = g.int(1, 10)
        enc = ''.join(chr((ord(c) - 65 + k) % 26 + 65) for c in w)
        g.add('Cryptography', 2, f'A Caesar cipher moved every letter FORWARD by {k}. The ciphertext is {enc}. What is the plaintext?', w,
              [''.join(chr((ord(c) - 65 + d) % 26 + 65) for c in enc) for d in (-k + 1, -k - 1, -k + 2, k)], ['Move each letter BACK by the key.', 'Wrap around from A to Z.'],
              'Caesar cipher shifts letters by a fixed amount; decrypting shifts them back.', f'def caesar(t, k):\n    return "".join(chr((ord(c) - 65 + k) % 26 + 65) for c in t)\nprint(caesar("{enc}", -{k}))  # {w}', 'python', 'Only 25 keys exist, so it is trivial to brute-force.')

    def cr_b64():
        w = g.pick(['cat', 'key', 'admin', 'root', 'club', 'hello', 'cyber', 'lock']); e = base64.b64encode(w.encode()).decode()
        g.add('Cryptography', 3, f'Decode this Base64 text: {e}', w, [base64.b64encode(x.encode()).decode() if False else x for x in [w[::-1], w.upper(), w + '1', w[1:] or 'x']],
              ['Base64 turns every 3 bytes into 4 characters.', 'A trailing = is padding.'], 'Base64 is an ENCODING (not encryption): anyone can reverse it.', f'import base64\nprint(base64.b64decode("{e}").decode())  # {w}', 'python', 'Never use Base64 to hide secrets.')

    def cr_hex():
        w = g.pick(['Hi', 'OK', 'Go', 'AB', 'Hey', 'Yes']); h = w.encode().hex()
        g.add('Cryptography', 3, f'The bytes 0x{" 0x".join(h[i:i+2] for i in range(0, len(h), 2))} are ASCII. What text is it?', w, [w.lower() if w.lower() != w else w.upper(), w[::-1], w + '!', w[0] + 'x'],
              ['A = 0x41, a = 0x61, 0 = 0x30.', 'Each byte is one character.'], 'Hex is a compact way to write bytes; ASCII maps numbers to characters.', f'print(bytes.fromhex("{h}").decode())  # {w}', 'python', 'Hex dumps are how you inspect files and packets.')

    def cr_xor():
        a = g.int(1, 15); b = g.int(1, 15)
        g.add('Cryptography', 3, f'What is {a} XOR {b} (decimal numbers)?', a ^ b, [a & b, a | b, a + b, (a ^ b) + 1], ['XOR is 1 only where the bits differ.', f'{a} = {format(a, "04b")}, {b} = {format(b, "04b")}.'],
              'XOR returns 1 when the two bits are different. Applying the same key twice undoes it.', f'print({a} ^ {b})  # {a ^ b}', 'python', 'XOR is the core of stream ciphers and one-time pads.')

    def cr_hashlen():
        alg, ln = g.pick([('MD5', 32), ('SHA-1', 40), ('SHA-256', 64), ('SHA-512', 128)])
        g.add('Cryptography', 2, f'How many hex characters long is a {alg} digest?', ln, [x for x in [32, 40, 64, 128, 56, 16] if x != ln][:3], ['Hex digit = 4 bits.', f'{alg} produces {ln * 4} bits.'],
              'MD5 = 128 bits (32 hex), SHA-1 = 160 (40), SHA-256 = 256 (64), SHA-512 = 512 (128).', f'import hashlib\nprint(len(hashlib.{alg.lower().replace("-", "")}(b"x").hexdigest()))  # {ln}', 'python', 'Digest size tells you which hash you are looking at.')

    def cr_pow():
        n = g.pick([33, 35, 39, 55]); m = g.int(2, 9); e = g.pick([3, 5, 7]); c = pow(m, e, n)
        g.add('Cryptography', 4, f'Toy RSA: n = {n}, public exponent e = {e}. Encrypt the message m = {m} with c = m^e mod n. What is c?', c, [(c + d) % n for d in (1, 2, 3, 5)],
              [f'Compute {m}^{e} first.', f'Then take the remainder after dividing by {n}.'], 'RSA encryption is modular exponentiation: c = m^e mod n.', f'print(pow({m}, {e}, {n}))  # {c}', 'python', 'Real RSA uses numbers with 2048+ bits.')

    CATS = {'Symmetric encryption': ['AES', 'DES', 'ChaCha20', '3DES'], 'Asymmetric encryption': ['RSA', 'ECC', 'ElGamal', 'Diffie-Hellman'], 'Hash function': ['SHA-256', 'MD5', 'SHA-3', 'BLAKE2'], 'Password hashing': ['bcrypt', 'scrypt', 'Argon2', 'PBKDF2']}
    def cr_cat():
        cat = g.pick(list(CATS)); a = g.pick(CATS[cat]); others = [x for c, xs in CATS.items() if c != cat for x in xs]
        g.add('Cryptography', 1, f'Which of these is an example of "{cat.lower()}"?', a, g.sample(others, 3), ['Think about whether one key or two keys are used.', 'Hashes cannot be reversed.'],
              'Symmetric = one shared key, asymmetric = public/private pair, hash = one-way fingerprint, password hashing = deliberately slow hash.', f'# {a}: {cat.lower()}', 'text', 'Choose the right tool: never encrypt passwords, hash them.')

    g.fill('Cryptography', 36, [cr_caesar, cr_b64, cr_hex, cr_xor, cr_hashlen, cr_pow, cr_cat])

    # ------------------------------------------------------------------ Python for Security
    def ps_ord():
        c = g.pick('ABCDEFGHJKMNPRSTW'); k = g.int(1, 5)
        code = f'print(chr(ord("{c}") + {k}), ord("{c}"))'
        mut = [code.replace('+ ', '- '), code.replace('chr(', 'str('), code.replace(f'+ {k}', f'+ {k+1}'), code.replace('ord("' + c + '"))', 'ord("' + c.lower() + '"))')]
        g.code_q('Python for Security', 2, g.py, code, mut, ['ord gives the number of a character, chr does the reverse.', f'A is 65, B is 66...'],
                 'ord(c) gives the character code; chr(n) turns a code back into a character.', 'Caesar ciphers and XOR scripts use ord/chr.', 'python')

    def ps_bytes():
        w = g.pick(['Hi', 'OK', 'Go', 'abc']); 
        code = f'b = "{w}".encode()\nprint(b.hex(), len(b), b[0])'
        mut = [code.replace('b[0]', 'b[-1]'), code.replace('b.hex()', 'b.hex().upper()'), code.replace('len(b)', 'len(b) + 1'), code.replace(f'"{w}"', f'"{w[::-1]}"')]
        g.code_q('Python for Security', 3, g.py, code, mut, ['encode() turns text into bytes.', 'Indexing bytes gives a number.', 'hex() shows two digits per byte.'],
                 'bytes are sequences of numbers 0-255; indexing a bytes object gives an int.', 'Network and crypto libraries work with bytes, not text.', 'python')

    def ps_re():
        ip = f'10.0.{g.int(0, 9)}.{g.int(1, 99)}'; user = g.pick(['root', 'admin', 'guest'])
        line = f'failed login for {user} from {ip} port {g.int(1000, 9999)}'
        code = f'import re\nline = "{line}"\nprint(re.findall(r"\\d+", line)[-1], re.search(r"for (\\w+)", line).group(1))'
        mut = [code.replace('[-1]', '[0]'), code.replace('group(1)', 'group(0)'), code.replace('\\\\d+', '\\\\w+'), code.replace('(\\\\w+)', '(\\\\d+)')]
        g.code_q('Python for Security', 4, g.py, code, mut, ['findall returns every match as a list.', '[-1] is the last match.', 'group(1) is the part in the first brackets.'],
                 'Regex pulls structured data out of log lines: \\d+ finds numbers, (\\w+) captures a word.', 'Parsing auth logs for failed logins is a classic security script.', 'python')

    def ps_ipaddr():
        ip = g.pick(['192.168.1.20', '10.1.2.3', '8.8.8.8', '172.16.5.4', '127.0.0.1', '1.1.1.1', '172.32.0.1'])
        code = f'import ipaddress\nip = ipaddress.ip_address("{ip}")\nprint(ip.is_private, ip.is_loopback)'
        mut = [code.replace('is_private, ip.is_loopback', 'is_loopback, ip.is_private'), code.replace('is_private', 'is_global'), code.replace('"' + ip + '"', '"192.168.1.20"') if ip != '192.168.1.20' else code.replace(ip, '8.8.8.8'), code.replace('is_loopback', 'is_multicast')]
        g.code_q('Python for Security', 3, g.py, code, mut, ['Private ranges: 10.x, 172.16-31.x, 192.168.x.', '127.x is the loopback (this computer).'],
                 'The ipaddress module knows private, loopback and global ranges.', 'Scripts use it to ignore internal traffic or block outside IPs.', 'python')

    def ps_secrets():
        n = g.int(4, 16); fn = g.pick(['token_hex', 'token_urlsafe'])
        code = f'import secrets\nprint(len(secrets.token_hex({n})), len(bytes.fromhex(secrets.token_hex({n}))))'
        mut = [code.replace('token_hex(' + str(n) + '))', 'token_hex(' + str(n) + ') * 2)', 1), code.replace(', len(bytes.fromhex(secrets.token_hex(' + str(n) + '))))', ', ' + str(n * 4) + ')'), code.replace('len(secrets', 'len(secrets', 1).replace(f'token_hex({n}))', f'token_hex({n + 1}))', 1), code.replace(f'({n})', f'({n // 2 or 1})')]
        g.code_q('Python for Security', 3, g.py, code, mut, ['token_hex(n) makes n random BYTES.', 'Each byte becomes 2 hex characters.'],
                 'secrets.token_hex(n) gives n random bytes as 2n hex characters, from a secure source.', 'Use secrets, not random, for tokens and passwords.', 'python')

    def ps_url():
        h = g.pick(['club.dev', 'login.example.com', 'a.org']); p = g.pick(['/admin', '/api/v1', '/x'])
        code = f'from urllib.parse import urlparse, parse_qs\nu = urlparse("https://{h}{p}?id={g.int(1, 99)}&t=7")\nprint(u.netloc, u.path, parse_qs(u.query)["t"][0])'
        mut = [code.replace('u.netloc', 'u.scheme'), code.replace('u.path', 'u.query'), code.replace('["t"]', '["id"]'), code.replace('u.netloc, ', '')]
        g.code_q('Python for Security', 2, g.py, code, mut, ['netloc is the host name.', 'parse_qs gives lists of values.'],
                 'urlparse splits a URL; parse_qs turns the query string into a dictionary of lists.', 'Security tools validate and filter URLs with it.', 'python')

    def ps_xor():
        key = g.int(1, 15); xs = [g.int(1, 30) for _ in range(3)]
        code = f'key = {key}\ndata = {xs}\nenc = [x ^ key for x in data]\nprint(sum(e ^ key for e in enc), enc[0])'
        mut = [code.replace('enc[0]', 'enc[-1]'), code.replace('sum(e ^ key for e in enc)', 'sum(enc)'), code.replace('x ^ key', 'x + key'), code.replace('e ^ key for', 'e for')]
        g.code_q('Python for Security', 4, g.py, code, mut, ['XOR with the same key twice returns the original.', 'So the sum equals the sum of data.'],
                 'XOR encryption is reversible: (x ^ key) ^ key == x.', 'Simple XOR obfuscation shows up in malware samples.', 'python')

    g.fill('Python for Security', 32, [ps_ord, ps_bytes, ps_re, ps_ipaddr, ps_secrets, ps_url, ps_xor])

    # ------------------------------------------------------------------ ML & DL (computed)
    def ml_metric():
        tot = g.pick([20, 40, 50, 100]); tp = g.int(tot // 5, tot // 3); tn = g.int(tot // 4, tot // 2); fp = g.int(1, tot // 10 + 2); fn = tot - tp - tn - fp
        if fn < 1: return
        kind = g.pick(['accuracy', 'precision', 'recall'])
        acc = (tp + tn) / tot; pre = tp / (tp + fp); rec = tp / (tp + fn)
        vals = {'accuracy': acc, 'precision': pre, 'recall': rec}
        f = lambda v: f'{v:.2f}'
        ans = f(vals[kind]); wr = [f(v) for k, v in vals.items() if k != kind] + [f(1 - vals[kind]), f(2 * pre * rec / (pre + rec))]
        g.add('Machine Learning', 3, f'A classifier gives TP = {tp}, TN = {tn}, FP = {fp}, FN = {fn}. What is the {kind} (2 decimals)?', ans, wr,
              {'accuracy': ['Correct predictions / all predictions.', '(TP + TN) / total.'], 'precision': ['Of everything predicted positive, how many were right?', 'TP / (TP + FP).'], 'recall': ['Of all real positives, how many were found?', 'TP / (TP + FN).']}[kind],
              'Accuracy = (TP+TN)/all, precision = TP/(TP+FP), recall = TP/(TP+FN).', f'tp, tn, fp, fn = {tp}, {tn}, {fp}, {fn}\nprint(round({"(tp + tn) / (tp + tn + fp + fn)" if kind == "accuracy" else "tp / (tp + fp)" if kind == "precision" else "tp / (tp + fn)"}, 2))  # {ans}', 'python',
              'Accuracy alone is misleading when classes are unbalanced.')

    def ml_mse():
        y = [g.int(1, 9) for _ in range(4)]; p = [v + g.pick([-2, -1, 1, 2]) for v in y]
        mse = sum((a - b) ** 2 for a, b in zip(y, p)) / 4; mae = sum(abs(a - b) for a, b in zip(y, p)) / 4
        ans = f'{mse:g}'
        g.add('Machine Learning', 3, f'True values {y}, predictions {p}. What is the mean squared error?', ans, [f'{mae:g}', f'{mse * 4:g}', f'{mse + 1:g}', f'{mae * 2:g}'],
              ['Subtract, square, then average.', 'Squaring makes every error positive.'], 'MSE = average of (prediction - truth)^2. It punishes big errors more than MAE.',
              f'y = {y}\np = {p}\nprint(sum((a - b) ** 2 for a, b in zip(y, p)) / len(y))  # {ans}', 'python', 'MSE is the default loss for regression.')

    def ml_split():
        n = g.pick([100, 150, 200, 500, 1000]); pct = g.pick([20, 25, 30])
        test = n * pct // 100
        g.add('Machine Learning', 1, f'You have {n} samples and use a {100 - pct}/{pct} train/test split. How many samples are in the test set?', test, [n - test, test * 2, n // 10, test + 10],
              [f'{pct}% of {n}.'], 'A train/test split keeps some data unseen so you can measure real performance.', f'n = {n}\nprint(n * {pct} // 100)  # {test}', 'python', 'Never tune your model on the test set.')

    def ml_kfold():
        n = g.pick([100, 200, 500]); k = g.pick([4, 5, 10])
        g.add('Machine Learning', 2, f'With {n} samples and {k}-fold cross-validation, how many samples are in each validation fold?', n // k, [n - n // k, n // (k + 1), n * k, n // (k * 2)],
              ['Divide the data into k equal parts.'], 'In k-fold CV each part is used once as validation while the others train.', f'print({n} // {k})  # {n // k}', 'python', 'Cross-validation gives a more stable score than one split.')

    def ml_norm():
        lo = g.int(0, 20); hi = lo + g.pick([10, 20, 50, 100]); x = lo + (hi - lo) * g.pick([1, 2, 3]) // 4
        v = (x - lo) / (hi - lo)
        g.add('Machine Learning', 3, f'Min-max scale x = {x} when the feature ranges from {lo} to {hi}. What is the result?', f'{v:g}', [f'{(x - lo) / hi:g}', f'{x / hi:g}', f'{1 - v:g}', f'{(hi - x) / hi:g}'],
              ['(x - min) / (max - min).'], 'Min-max scaling squeezes a feature into the range 0 to 1.', f'x, lo, hi = {x}, {lo}, {hi}\nprint((x - lo) / (hi - lo))  # {v:g}', 'python', 'Scaling helps distance-based and gradient-based models.')

    g.fill('Machine Learning', 16, [ml_metric, ml_mse, ml_split, ml_kfold, ml_norm])

    def dl_dense():
        a = g.pick([4, 8, 10, 16, 32, 64, 128]); b = g.pick([2, 4, 8, 10, 16, 32, 64])
        g.add('Deep Learning', 3, f'A Dense layer takes {a} inputs and has {b} neurons (with bias). How many trainable parameters does it have?', a * b + b, [a * b, a + b, a * b + a, (a + 1) * (b + 1)],
              ['Each neuron has one weight per input.', 'Add one bias per neuron.'], 'Dense layer parameters = inputs x neurons + neurons (biases).', f'from tensorflow import keras\nlayer = keras.layers.Dense({b})\n# input size {a}: {a} * {b} + {b} = {a * b + b} parameters', 'python', 'Parameter count tells you how big a model is.')

    def dl_conv():
        w = g.pick([28, 32, 64]); k = g.pick([3, 5]); p = g.pick([0, 1, 2]); s = g.pick([1, 2])
        if (w - k + 2 * p) % s: return
        o = (w - k + 2 * p) // s + 1
        g.add('Deep Learning', 4, f'A {w}x{w} image goes through a {k}x{k} convolution with padding {p} and stride {s}. What is the output width?', o, [o + 1, o - 1, w - k, w // s],
              ['Formula: (W - K + 2P) / S + 1.'], 'Conv output size = (W - K + 2P) / S + 1.', f'w, k, p, s = {w}, {k}, {p}, {s}\nprint((w - k + 2 * p) // s + 1)  # {o}', 'python', 'Padding "same" keeps the size; stride 2 halves it.')

    def dl_batch():
        n = g.pick([1000, 5000, 6400, 10000, 60000]); b = g.pick([32, 64, 100, 128]); e = g.pick([3, 5, 10])
        steps = -(-n // b)
        g.add('Deep Learning', 2, f'Training data has {n} samples, batch size {b}. How many weight updates happen in ONE epoch (round up)?', steps, [n // b + 2, n * b, steps * e, n // (b * 2)],
              ['One update per batch.', 'Divide samples by batch size and round up.'], 'Steps per epoch = ceil(samples / batch size).', f'import math\nprint(math.ceil({n} / {b}))  # {steps}', 'python', 'Smaller batches mean more, noisier updates.')

    def dl_flat():
        h = g.pick([7, 8, 14]); w = h; c = g.pick([16, 32, 64])
        g.add('Deep Learning', 3, f'A feature map is {h}x{w} with {c} channels. After Flatten, how many values are there?', h * w * c, [h * w, h + w + c, h * c, h * w * c * 2],
              ['Multiply height x width x channels.'], 'Flatten turns a feature map into one long vector: H x W x C values.', f'print({h} * {w} * {c})  # {h * w * c}', 'python', 'Flatten connects convolution layers to Dense layers.')

    def dl_relu():
        xs = [g.int(-5, 6) for _ in range(5)]
        code = f'import numpy as np\nx = np.array({xs})\nprint(np.maximum(0, x).sum(), (x > 0).sum())'
        mut = [code.replace('np.maximum(0, x)', 'np.abs(x)'), code.replace('(x > 0).sum()', '(x < 0).sum()'), code.replace('np.maximum(0, x)', 'x'), code.replace('np.maximum(0, x).sum()', 'np.minimum(0, x).sum()')]
        g.code_q('Deep Learning', 2, g.py, code, mut, ['ReLU keeps positives and turns negatives into 0.', '(x > 0).sum() counts positive items.'],
                 'ReLU(x) = max(0, x). It is the most common activation in deep networks.', 'ReLU is cheap and avoids vanishing gradients for positive values.', 'python')

    g.fill('Deep Learning', 16, [dl_dense, dl_conv, dl_batch, dl_flat, dl_relu])
