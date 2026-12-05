"""Concept questions built from small tables: (term, what it does, code example)."""

HTML = [
 ('<a>', 'creates a link to another page', '<a href="/about">About us</a>'),
 ('<img>', 'shows an image', '<img src="logo.png" alt="Club logo">'),
 ('<ul>', 'starts a bulleted list', '<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n</ul>'),
 ('<ol>', 'starts a numbered list', '<ol>\n  <li>Plan</li>\n  <li>Build</li>\n</ol>'),
 ('<li>', 'marks one item inside a list', '<ul><li>One item</li></ul>'),
 ('<form>', 'wraps inputs that are sent to a server', '<form action="/signup" method="post">\n  <input name="email">\n</form>'),
 ('<input>', 'creates a field the user can fill in', '<input type="text" name="name">'),
 ('<button>', 'creates a clickable button', '<button type="submit">Send</button>'),
 ('<table>', 'shows data in rows and columns', '<table>\n  <tr><td>Abel</td><td>90</td></tr>\n</table>'),
 ('<tr>', 'defines one row of a table', '<table><tr><td>cell</td></tr></table>'),
 ('<td>', 'defines one cell in a table row', '<tr><td>Score</td></tr>'),
 ('<nav>', 'wraps the main navigation links', '<nav>\n  <a href="/">Home</a>\n</nav>'),
 ('<footer>', 'holds closing information like copyright', '<footer>&copy; 2026 Code Club</footer>'),
 ('<section>', 'groups related content under a heading', '<section>\n  <h2>News</h2>\n</section>'),
 ('<label>', 'gives a caption to a form control', '<label for="mail">Email</label>\n<input id="mail">'),
 ('<textarea>', 'creates a multi-line text box', '<textarea rows="4"></textarea>'),
 ('<select>', 'creates a dropdown list', '<select>\n  <option>Cyber</option>\n</select>'),
 ('<br>', 'inserts a line break', 'Line one<br>Line two'),
 ('<video>', 'embeds a video player', '<video src="demo.mp4" controls></video>'),
 ('<script>', 'adds or links JavaScript', '<script src="app.js"></script>'),
 ('<meta charset>', 'declares the text encoding of the page', '<meta charset="utf-8">'),
 ('<h1>', 'marks the main heading of the page', '<h1>Welcome</h1>'),
]
CSS = [
 ('display: flex', 'lays children out in a flexible row or column', '.row { display: flex; }'),
 ('position: absolute', 'places an element relative to its nearest positioned ancestor', '.badge { position: absolute; top: 0; }'),
 ('margin', "adds space outside an element's border", '.card { margin: 16px; }'),
 ('padding', 'adds space between the content and the border', '.card { padding: 12px; }'),
 ('border-radius', 'rounds the corners of an element', '.btn { border-radius: 8px; }'),
 ('z-index', 'decides which overlapping element is on top', '.modal { z-index: 100; }'),
 ('opacity', 'makes an element see-through', '.ghost { opacity: 0.5; }'),
 ('overflow: hidden', 'clips content that spills outside the box', '.box { overflow: hidden; }'),
 ('text-align: center', 'centers text horizontally', 'h1 { text-align: center; }'),
 ('justify-content', 'aligns flex items along the main axis', '.row { display: flex; justify-content: space-between; }'),
 ('align-items', 'aligns flex items along the cross axis', '.row { display: flex; align-items: center; }'),
 ('grid-template-columns', 'defines the columns of a grid', '.grid { display: grid; grid-template-columns: 1fr 1fr 1fr; }'),
 ('box-shadow', 'draws a shadow around an element', '.card { box-shadow: 0 2px 8px rgba(0,0,0,.2); }'),
 ('font-weight', 'makes text thinner or bolder', 'h1 { font-weight: 700; }'),
 ('cursor: pointer', 'shows a hand when the mouse is over it', '.btn { cursor: pointer; }'),
 ('transition', 'animates a property change smoothly', '.btn { transition: background .2s; }'),
 ('@media', 'applies styles only at certain screen sizes', '@media (max-width: 600px) { .menu { display: none; } }'),
 (':hover', 'styles an element while the mouse is over it', '.btn:hover { background: navy; }'),
 ('gap', 'sets the space between flex or grid items', '.grid { display: grid; gap: 12px; }'),
 ('line-height', 'sets the height of each line of text', 'p { line-height: 1.6; }'),
 ('box-sizing: border-box', 'includes padding and border inside the width', '* { box-sizing: border-box; }'),
 ('position: sticky', 'keeps an element visible while scrolling past it', 'header { position: sticky; top: 0; }'),
]
REACT = [
 ('useState', 'stores a value and re-renders when it changes', 'const [count, setCount] = useState(0);'),
 ('useEffect', 'runs side effects after the component renders', 'useEffect(() => { document.title = name; }, [name]);'),
 ('props', 'read-only data passed from a parent to a child', 'function Hello({ name }) { return <h1>{name}</h1>; }'),
 ('key', 'helps React track items in a rendered list', '{items.map(i => <li key={i.id}>{i.name}</li>)}'),
 ('JSX', 'HTML-like syntax written inside JavaScript', 'const el = <h1 className="title">Hi</h1>;'),
 ('useRef', 'holds a value that does not trigger a re-render', 'const box = useRef(null);'),
 ('useContext', 'reads a value shared by a context provider', 'const theme = useContext(ThemeContext);'),
 ('useMemo', 'caches a computed value between renders', 'const total = useMemo(() => sum(items), [items]);'),
 ('useCallback', 'caches a function between renders', 'const add = useCallback(() => setN(n + 1), [n]);'),
 ('Fragment', 'groups elements without adding a DOM node', 'return <><Header /><Main /></>;'),
 ('onClick', 'the attribute that handles a click event', '<button onClick={() => setOpen(true)}>Open</button>'),
 ('controlled input', 'an input whose value lives in React state', '<input value={text} onChange={e => setText(e.target.value)} />'),
 ('lifting state up', 'moving shared state to the closest common parent', '// Parent owns "selected" and passes it to both children'),
 ('conditional rendering', 'showing different UI depending on a condition', '{loggedIn ? <Dashboard /> : <Login />}'),
 ('children', 'the content placed between a component\'s tags', 'function Card({ children }) { return <div>{children}</div>; }'),
 ('React.memo', 'skips re-rendering when props did not change', 'const Row = React.memo(function Row(props) { /* ... */ });'),
 ('useReducer', 'manages complex state with a reducer function', 'const [state, dispatch] = useReducer(reducer, initial);'),
 ('virtual DOM', 'an in-memory copy React compares to update the page efficiently', '// React diffs the old and new virtual DOM, then patches the real DOM'),
]
TS = [
 ('interface', 'describes the shape of an object', 'interface User { id: number; name: string; }'),
 ('type alias', 'gives a name to any type', 'type Id = string | number;'),
 ('union type', 'allows a value to be one of several types', 'let id: string | number = 5;'),
 ('generics', 'let one function or type work with many types', 'function first<T>(xs: T[]): T { return xs[0]; }'),
 ('enum', 'a named set of constants', 'enum Role { Admin, Member }'),
 ('any', 'turns off type checking for a value', 'let x: any = 5; x.foo();'),
 ('unknown', 'a safe type that must be checked before use', 'let x: unknown = 5;\nif (typeof x === "number") x.toFixed();'),
 ('readonly', 'prevents a property from being reassigned', 'interface P { readonly id: number }'),
 ('optional property', 'marks a property that may be missing', 'interface U { name: string; nick?: string }'),
 ('tuple', 'an array with fixed length and fixed types', 'let p: [string, number] = ["Abel", 20];'),
 ('as const', 'makes a literal deeply readonly with literal types', 'const roles = ["admin", "user"] as const;'),
 ('keyof', 'produces a union of an object type\'s keys', 'type K = keyof { a: 1; b: 2 }; // "a" | "b"'),
 ('Partial<T>', 'makes every property of T optional', 'type Draft = Partial<User>;'),
 ('Pick<T, K>', 'builds a type with only some keys of T', 'type Name = Pick<User, "name">;'),
 ('Omit<T, K>', 'builds a type without some keys of T', 'type NoId = Omit<User, "id">;'),
 ('never', 'the type of something that can never happen', 'function fail(msg: string): never { throw new Error(msg); }'),
 ('type guard', 'a check that narrows a value to a more exact type', 'if (typeof v === "string") v.toUpperCase();'),
 ('non-null assertion', 'tells TypeScript a value is not null or undefined', 'const el = document.getElementById("app")!;'),
]
WEBSEC = [  # (name, what happens, best defence)
 ('XSS', "an attacker's script runs in other users' browsers", 'escape output and set a Content-Security-Policy', 'element.innerHTML = userInput; // dangerous\nelement.textContent = userInput; // safe'),
 ('SQL injection', "the attacker's input changes the meaning of a database query", 'use parameterized queries', 'db.query("SELECT * FROM users WHERE id = $1", [id]);'),
 ('CSRF', 'a malicious site makes your logged-in browser send an unwanted request', 'use anti-CSRF tokens and SameSite cookies', 'Set-Cookie: sid=abc; SameSite=Lax; Secure; HttpOnly'),
 ('Clickjacking', 'a hidden frame tricks you into clicking something you cannot see', 'send X-Frame-Options or frame-ancestors', 'Content-Security-Policy: frame-ancestors \'none\''),
 ('Brute force', 'an attacker tries many passwords until one works', 'rate limiting and account lockout', 'if (failedAttempts > 5) lockAccount(user);'),
 ('Phishing', 'a fake page tricks users into giving away their login', 'user training and multi-factor authentication', '# Check the domain before you type a password'),
 ('Man-in-the-middle', 'someone secretly reads or changes traffic between two parties', 'use HTTPS (TLS) everywhere', 'Strict-Transport-Security: max-age=31536000'),
 ('Session hijacking', 'an attacker steals a session cookie to act as you', 'HttpOnly and Secure cookies over HTTPS', 'Set-Cookie: sid=abc; HttpOnly; Secure'),
 ('Directory traversal', 'input like ../ reads files outside the intended folder', 'validate and normalise paths', 'const safe = path.basename(userFile);'),
 ('DoS', 'a flood of requests keeps real users out', 'rate limiting and a CDN or WAF', 'limiter({ windowMs: 60000, max: 100 })'),
 ('Weak password storage', 'passwords are saved in plain text or with a fast hash', 'hash with bcrypt, scrypt or Argon2', 'const hash = await bcrypt.hash(password, 12);'),
 ('Open redirect', 'a site sends users to a URL taken from the request', 'allow only known redirect targets', 'if (!ALLOWED.includes(url)) url = "/";'),
]
ML = [
 ('overfitting', 'the model memorises the training data and fails on new data', 'train acc 99%, test acc 70%'),
 ('underfitting', 'the model is too simple to learn the pattern', 'LinearRegression().fit(X, y)  # curve data, poor fit'),
 ('training set', 'the data used to fit the model', 'X_train, X_test = train_test_split(X, test_size=0.2)'),
 ('test set', 'held-out data used to measure final performance', 'score = model.score(X_test, y_test)'),
 ('validation set', 'data used to tune settings during development', 'X_val = X[:100]'),
 ('feature', 'an input variable the model learns from', 'X = df[["age", "score"]]'),
 ('label', 'the correct answer the model should predict', 'y = df["passed"]'),
 ('supervised learning', 'learning from examples that have correct answers', 'model.fit(X, y)'),
 ('unsupervised learning', 'finding structure in data without labels', 'KMeans(n_clusters=3).fit(X)'),
 ('classification', 'predicting a category such as spam or not spam', 'LogisticRegression().fit(X, y)'),
 ('regression', 'predicting a number such as a price', 'LinearRegression().fit(X, price)'),
 ('clustering', 'grouping similar items without labels', 'labels = KMeans(3).fit_predict(X)'),
 ('gradient descent', 'repeatedly nudging weights to reduce the loss', 'w = w - lr * gradient'),
 ('learning rate', 'how big each weight update step is', 'optimizer = SGD(lr=0.01)'),
 ('cross-validation', 'rotating validation folds to estimate performance', 'cross_val_score(model, X, y, cv=5)'),
 ('regularization', 'a penalty that discourages overly complex models', 'Ridge(alpha=1.0)'),
 ('confusion matrix', 'a table of correct and wrong predictions per class', 'confusion_matrix(y_true, y_pred)'),
 ('feature scaling', 'putting features on a similar range', 'StandardScaler().fit_transform(X)'),
]
DL = [
 ('activation function', 'adds non-linearity so networks can learn complex patterns', 'layers.Dense(64, activation="relu")'),
 ('ReLU', 'outputs the input if positive, otherwise 0', 'relu = lambda x: max(0, x)'),
 ('sigmoid', 'squashes any number into the range 0 to 1', 'sigmoid = lambda x: 1 / (1 + math.exp(-x))'),
 ('softmax', 'turns scores into probabilities that add up to 1', 'layers.Dense(10, activation="softmax")'),
 ('epoch', 'one full pass over the training data', 'model.fit(X, y, epochs=10)'),
 ('batch', 'a small group of samples processed together', 'model.fit(X, y, batch_size=32)'),
 ('backpropagation', 'passes the error backward to compute gradients', 'loss.backward()'),
 ('CNN', 'a network that uses filters, ideal for images', 'layers.Conv2D(32, 3, activation="relu")'),
 ('RNN', 'a network with memory, made for sequences', 'layers.LSTM(64)'),
 ('dropout', 'randomly switches off neurons while training to reduce overfitting', 'layers.Dropout(0.5)'),
 ('loss function', 'measures how wrong the predictions are', 'model.compile(loss="categorical_crossentropy")'),
 ('optimizer', 'the algorithm that updates the weights (Adam, SGD)', 'model.compile(optimizer="adam")'),
 ('transfer learning', 'reusing a pretrained model for a new task', 'base = ResNet50(weights="imagenet", include_top=False)'),
 ('pooling', 'shrinks a feature map by summarising small regions', 'layers.MaxPooling2D(2)'),
 ('embedding', 'a dense vector that represents a word or item', 'layers.Embedding(10000, 64)'),
 ('transformer', 'an architecture built on attention', 'layers.MultiHeadAttention(num_heads=8, key_dim=64)'),
 ('vanishing gradient', 'gradients shrink so early layers barely learn', '# deep sigmoid networks: gradients near 0'),
 ('overfitting', 'training score is great but new-data score is poor', 'val_loss rises while loss falls'),
]


def cap(s): return s[0].upper() + s[1:]


def build_tables(g):
    def level(i, n): return 1 + (i * 3) // n

    def term_def(lang, rows, kind, slang, f1=True, f2=True, quota=None):
        """F1: pick the term from a description. F2: pick the description of a term."""
        n = len(rows)
        for i, (term, what, code) in enumerate(rows):
            others = [r for j, r in enumerate(rows) if j != i]
            d = level(i, n)
            if f1:
                g.add(lang, d, f'Which {kind} {what}?', term, [o[0] for o in g.sample(others, 3)],
                      ['Think about what you would use it for.', 'Look at the wording of the question for a clue.'],
                      f'{term}: it {what}.', code, slang, f'Learn {term} by using it in a tiny example.')
            if f2:
                g.add(lang, min(d + 1, 4), f'What does {term} do?' if lang in ('HTML', 'CSS') else f'In {lang}, what is {term}?', cap(what),
                      [cap(o[1]) for o in g.sample(others, 3)], ['Recall where you have seen it in code.', 'Rule out the options that describe other things.'],
                      f'{term}: it {what}.', code, slang, f'Learn {term} by using it in a tiny example.')

    term_def('HTML', HTML, 'tag', 'html')
    term_def('CSS', CSS, 'CSS feature', 'css')
    term_def('React', REACT, 'React feature', 'jsx')
    term_def('TypeScript', TS, 'TypeScript feature', 'typescript')
    term_def('Machine Learning', ML, 'machine-learning term', 'python', f1=True, f2=True)
    term_def('Deep Learning', DL, 'deep-learning term', 'python', f1=True, f2=True)

    n = len(WEBSEC)
    for i, (name, what, fix, code) in enumerate(WEBSEC):
        others = [r for j, r in enumerate(WEBSEC) if j != i]
        d = level(i, n)
        g.add('Web Security', d, f'Which attack is this: {what}?', name, [o[0] for o in g.sample(others, 3)], ['Match the description to the attack name.'],
              f'{name}: {what}. Defence: {fix}.', code, 'text', 'Learn the defence together with the attack.')
        g.add('Web Security', min(d + 1, 4), f'What is the best defence against {name}?', cap(fix), [cap(o[2]) for o in g.sample(others, 3)], ['Each attack has a typical fix.', 'Rule out defences for other attacks.'],
              f'{name}: {what}. Defence: {fix}.', code, 'text', 'Learn the defence together with the attack.')
        g.add('Web Security', min(d + 1, 4), f'What describes {name}?', cap(what), [cap(o[1]) for o in g.sample(others, 3)], ['Think about who attacks whom.'],
              f'{name}: {what}. Defence: {fix}.', code, 'text', 'Learn the defence together with the attack.')
