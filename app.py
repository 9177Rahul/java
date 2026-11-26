import os, json, time, requests
from collections import defaultdict, deque
from flask import Flask, render_template, request, jsonify, abort
from syllabus import TOPICS, TREE, BY_SLUG

app = Flask(__name__)
JUDGE0 = os.environ.get('JUDGE0_URL', 'https://ce.judge0.com').rstrip('/')
HEAD = {'Content-Type': 'application/json'}
if os.environ.get('JUDGE0_KEY'):  # optional, for RapidAPI / hosted Judge0
    HEAD['X-RapidAPI-Key'] = os.environ['JUDGE0_KEY']
    HEAD['X-RapidAPI-Host'] = os.environ.get('JUDGE0_HOST', 'judge0-ce.p.rapidapi.com')

def load(t):
    """Content lives in content/<slug>.json so faculty can edit one topic at a time."""
    p = os.path.join(app.root_path, 'content', t['slug'] + '.json')
    if os.path.exists(p):
        with open(p, encoding='utf-8') as f:
            return {**json.load(f), 'authored': True}
    n = t['title']
    return {'authored': False,
      'story': f"This lesson on “{n}” is waiting for its story. Add a real-world story to content/{t['slug']}.json.",
      'explanation': [["Definition", f"Content for {n} has not been authored yet."]],
      'visual': {'steps': [n, 'Code', 'Compile', 'Run', 'Output']},
      'example': {'problem': f'Starter program for {n}.', 'code': 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Learning: ' + n + '");\n  }\n}',
                  'explanation': 'Prints a line of text.', 'output': 'Learning: ' + n, 'observations': ['The public class must be named Main.']},
      'quiz': {'mcq': [], 'concept': [], 'output': [], 'challenge': None}}

@app.get('/')
def home():
    return render_template('page.html', tree=TREE, topic=None, total=len(TOPICS))

@app.get('/topic/<slug>')
def topic(slug):
    if slug not in BY_SLUG: abort(404)
    i = BY_SLUG[slug]; t = TOPICS[i]
    return render_template('page.html', tree=TREE, topic=t, c=load(t), total=len(TOPICS),
        prev=TOPICS[i-1] if i else None, next=TOPICS[i+1] if i < len(TOPICS)-1 else None)

@app.post('/api/run-java')
def run_java():
    d = request.get_json(silent=True) or {}
    code, stdin = d.get('code', ''), d.get('stdin', '')
    if not isinstance(code, str) or not code.strip(): return jsonify(error='Enter a Java program first.'), 400
    if len(code) > 20000 or len(stdin) > 5000: return jsonify(error='Code or input too large.'), 413
    try:
        r = requests.post(f'{JUDGE0}/submissions?base64_encoded=false&wait=true', headers=HEAD, timeout=30,
            json={'source_code': code, 'language_id': 62, 'stdin': stdin, 'cpu_time_limit': 5})
        r.raise_for_status(); j = r.json()
        return jsonify(stdout=j.get('stdout'), stderr=j.get('stderr'), compile_output=j.get('compile_output'),
                       message=j.get('message'), status=(j.get('status') or {}).get('description'), time=j.get('time'))
    except requests.RequestException:
        return jsonify(error='Execution service unavailable. Try again shortly.'), 502

HITS = defaultdict(deque)
CHAT_MODEL = os.environ.get('CHAT_MODEL', 'claude-haiku-5-5')
SYLLABUS_TXT = '; '.join(t['title'] for t in TOPICS)
SYSTEM = ("You are OOPsVerse Tutor, a friendly Java teaching assistant for college students. "
  "Answer only questions about Java and object-oriented programming, especially this syllabus: " + SYLLABUS_TXT + ". "
  "If a question is unrelated, politely steer back to Java. Use simple beginner-friendly language, a short real-life analogy when helpful, "
  "and short correct Java examples in ``` code blocks (public class Main). Keep answers under 250 words. "
  "Do not write full assignment solutions; guide the student with hints and explanation instead.")

@app.post('/api/chat')
def chat():
    key = os.environ.get('ANTHROPIC_API_KEY')
    if not key: return jsonify(error='Chatbot is not configured yet: set ANTHROPIC_API_KEY on the server.'), 503
    ip = request.headers.get('X-Forwarded-For', request.remote_addr or '?').split(',')[0].strip()
    now = time.time(); q = HITS[ip]
    while q and now - q[0] > 60: q.popleft()
    if len(q) >= 15: return jsonify(error='Too many questions. Please wait a minute.'), 429
    q.append(now)
    d = request.get_json(silent=True) or {}
    msgs = [{'role': m['role'], 'content': m['content'][:2000]} for m in (d.get('messages') or [])[-10:]
            if isinstance(m, dict) and m.get('role') in ('user', 'assistant') and isinstance(m.get('content'), str) and m['content'].strip()]
    while msgs and msgs[0]['role'] != 'user': msgs.pop(0)
    if not msgs or msgs[-1]['role'] != 'user': return jsonify(error='Ask a question first.'), 400
    topic = str(d.get('topic', ''))[:80]
    system = SYSTEM + (f' The student is currently reading the topic "{topic}".' if topic else '')
    try:
        r = requests.post('https://api.anthropic.com/v1/messages', timeout=40,
            headers={'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'},
            json={'model': CHAT_MODEL, 'max_tokens': 700, 'system': system, 'messages': msgs})
        r.raise_for_status()
        text = ''.join(b.get('text', '') for b in r.json().get('content', []) if b.get('type') == 'text')
        return jsonify(reply=text or 'Sorry, I could not answer that.')
    except requests.RequestException:
        return jsonify(error='The tutor is unavailable right now. Try again shortly.'), 502

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 5000)))
