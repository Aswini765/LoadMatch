"""Read-aloud checks on the staff screens. A stand-in voice records what would be spoken and in
which language, so the test does not depend on the voices installed on the test machine.
Run: python3 tests/browser_speak.py http://localhost:4173/"""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
FAKE = """
window.__spoken = [];
window.__voices = %s;
class U { constructor(t) { this.text = t; this.lang = ''; this.voice = null; this.rate = 1; } }
const fake = {
  getVoices: () => window.__voices.map((l) => ({ lang: l, name: 'Test ' + l })),
  speak: (u) => { window.__spoken.push({ text: u.text, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 30); },
  cancel: () => { window.__cancelled = (window.__cancelled || 0) + 1; },
  addEventListener: () => {},
};
Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
window.SpeechSynthesisUtterance = U;
"""
R = []
def ok(name, cond, info=''):
    R.append((name, bool(cond)))
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  ← {info}'))

with sync_playwright() as pw:
    b = pw.chromium.launch()
    def page(voices):
        ctx = b.new_context(viewport={'width': 420, 'height': 900})
        ctx.add_init_script(FAKE % voices)
        p = ctx.new_page(); return p
    def c(p, sel): p.eval_on_selector(sel, 'e=>e.click()'); p.wait_for_timeout(350)

    # 1. English: reads the staff screen, not the language switch, no emojis
    p = page("['en-IN','hi-IN','kn-IN','te-IN']")
    p.goto(BASE); p.wait_for_timeout(800); c(p, '#home-staff'); p.wait_for_timeout(500)
    ok('V1 Speaker button on the staff screen', p.query_selector('#btn-speak') is not None)
    c(p, '#btn-speak'); p.wait_for_timeout(200)
    spoken = p.evaluate('window.__spoken')
    text = ' '.join(s['text'] for s in spoken)
    ok('V2 Reads the screen aloud in English (en-IN)', spoken and all(s['lang'] == 'en-IN' for s in spoken), spoken[:3])
    ok('V3 Does not read the language switch or emojis', 'हिंदी' not in text and 'ಕನ್ನಡ' not in text and '🔊' not in text and '🚚' not in text, text[:200])
    ok('V4 Says what is on the screen', len(text) > 20, text[:200])
    print('   heard (en):', text[:160])
    # 2. Kannada: switching language stops speech, label and voice follow the language
    c(p, '#lang-kn')
    ok('V5 Button label in Kannada', 'ಕೇಳಿ' in p.inner_text('#btn-speak'), p.inner_text('#btn-speak'))
    p.evaluate('window.__spoken = []'); c(p, '#btn-speak'); p.wait_for_timeout(200)
    spoken = p.evaluate('window.__spoken'); text = ' '.join(s['text'] for s in spoken)
    ok('V6 Reads in Kannada with the Kannada voice (kn-IN)', spoken and all(s['lang'] == 'kn-IN' for s in spoken), spoken[:3])
    ok('V7 What it reads is Kannada text', any('\u0c80' <= ch <= '\u0cff' for ch in text), text[:120])
    print('   heard (kn):', text[:160])
    # 3. Tap again stops
    p.evaluate('window.__spoken = []; window.__slow = true')
    c(p, '#btn-speak'); c(p, '#btn-speak')
    ok('V8 Tap again stops (button back to Read)', 'ಕೇಳಿ' in p.inner_text('#btn-speak'), p.inner_text('#btn-speak'))

    # 4. Phone without a Telugu voice: tells staff how to add one, does not read with a wrong voice
    p2 = page("['en-IN']")
    p2.goto(BASE); p2.wait_for_timeout(800); c(p2, '#home-staff'); c(p2, '#lang-te'); c(p2, '#btn-speak'); p2.wait_for_timeout(1500)
    ok('V9 No Telugu voice: nothing read with a wrong voice', p2.evaluate('window.__spoken.length') == 0, p2.evaluate('window.__spoken')[:2])
    ok('V10 No Telugu voice: message in Telugu says how to add it', p2.query_selector('#speak-msg') is not None and 'టెక్స్ట్-టు-స్పీచ్' in p2.inner_text('#speak-msg'), p2.inner_text('#speak-msg') if p2.query_selector('#speak-msg') else '')

    # 5. The count screen (store) also has it, in Hindi
    p3 = page("['en-IN','hi-IN']")
    p3.goto(BASE); p3.wait_for_timeout(800); c(p3, '#home-staff'); c(p3, '#lang-hi')
    tabs = p3.eval_on_selector_all('button[id^=staff-tab-], button[id^=tab-]', 'a=>a.map(x=>x.id)')
    for t in tabs:
        if 'receive' in t or 'count' in t or 'store' in t: c(p3, '#' + t); break
    c(p3, '#btn-speak'); p3.wait_for_timeout(200)
    sp = p3.evaluate('window.__spoken')
    ok('V11 Hindi: read with the Hindi voice', sp and all(s['lang'] == 'hi-IN' for s in sp), sp[:2])
    print('   heard (hi):', ' '.join(s['text'] for s in sp)[:160])
    b.close()

passed = sum(1 for _, x in R if x)
print(f'\n{passed} / {len(R)}')
