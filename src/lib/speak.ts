// Read the screen aloud for staff, in the language they picked, with the phone's own voice
// (free; on most phones it works without internet). If the phone has no voice for that language,
// we say so instead of reading Kannada or Telugu words with an English voice.

export type SpeakLang = 'en' | 'hi' | 'kn' | 'te';
const TAG: Record<SpeakLang, string> = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', te: 'te-IN' };

export const SPEAK_TEXT: Record<string, Record<SpeakLang, string>> = {
  read: { en: 'Read aloud', hi: 'सुनें', kn: 'ಕೇಳಿ', te: 'వినండి' },
  stop: { en: 'Stop', hi: 'रोकें', kn: 'ನಿಲ್ಲಿಸಿ', te: 'ఆపండి' },
  noVoice: {
    en: 'This phone has no English voice. Add one in phone Settings → Text-to-speech.',
    hi: 'इस फ़ोन में हिंदी आवाज़ नहीं है। फ़ोन की सेटिंग → टेक्स्ट-टू-स्पीच में जोड़ें।',
    kn: 'ಈ ಫೋನ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ. ಫೋನ್ ಸೆಟ್ಟಿಂಗ್ → ಟೆಕ್ಸ್ಟ್-ಟು-ಸ್ಪೀಚ್‌ನಲ್ಲಿ ಸೇರಿಸಿ.',
    te: 'ఈ ఫోన్‌లో తెలుగు వాయిస్ లేదు. ఫోన్ సెట్టింగ్స్ → టెక్స్ట్-టు-స్పీచ్‌లో జోడించండి.',
  },
  unsupported: {
    en: 'Reading aloud does not work in this browser. Open LoadMatch in Chrome.',
    hi: 'इस ब्राउज़र में पढ़कर सुनाना काम नहीं करता। LoadMatch को Chrome में खोलें।',
    kn: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಓದಿ ಹೇಳುವುದು ಕೆಲಸ ಮಾಡುವುದಿಲ್ಲ. LoadMatch ಅನ್ನು Chrome ನಲ್ಲಿ ತೆರೆಯಿರಿ.',
    te: 'ఈ బ్రౌజర్‌లో చదివి వినిపించడం పనిచేయదు. LoadMatch ను Chrome లో తెరవండి.',
  },
};

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

// Screen text → what a person would say: no emojis or arrows, one line per thing, no repeats
export function cleanForSpeech(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (let line of raw.split(/\n+/)) {
    line = line
      .replace(/\p{Extended_Pictographic}|[\u2713\u2714\u2717\u2718\u2716]|\uFE0F|\u200D/gu, ' ')
      .replace(/[›‹▼▲▶◀→←↑↓•·|]/g, ', ')
      .replace(/\s*,\s*(,\s*)+/g, ', ')
      .replace(/\s+/g, ' ')
      .replace(/\s+,/g, ',')
      .replace(/^[\s,.:;-]+|[\s,:;-]+$/g, '')
      .trim();
    if (line.length < 2 || seen.has(line)) continue;
    seen.add(line);
    out.push(line);
  }
  return out;
}

// The text of a screen part as a person sees it: one line per block (card, button, row), leaving out
// anything hidden or marked data-noread (the language switch, the speaker itself)
const INLINE = new Set(['inline', 'inline-block', 'contents']);
export function readableText(root: HTMLElement): string[] {
  const lines: string[] = [];
  let cur = '';
  const flush = () => { if (cur.trim()) lines.push(cur); cur = ''; };
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) { cur += (n.textContent || '').replace(/\s+/g, ' '); return; }
    if (n.nodeType !== Node.ELEMENT_NODE) return;
    const el = n as HTMLElement;
    if (el.hasAttribute('data-noread') || ['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'SELECT', 'svg'].includes(el.tagName)) return;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return;
    const block = !INLINE.has(st.display) || el.tagName === 'BUTTON' || el.tagName === 'BR';
    if (block) flush();
    el.childNodes.forEach(walk);
    if (block) flush();
  };
  walk(root);
  flush();
  return cleanForSpeech(lines.join('\n'));
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const now = window.speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((res) => {
    const done = () => res(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1200); // some phones never fire the event
  });
}

export async function voiceFor(lang: SpeakLang): Promise<SpeechSynthesisVoice | null> {
  const want = TAG[lang].toLowerCase();
  const vs = await loadVoices();
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase();
  return vs.find((v) => norm(v) === want) || vs.find((v) => norm(v).startsWith(lang + '-') || norm(v) === lang) || null;
}

// Speak the lines one after another (short pieces: some phones stop long speech halfway).
// Resolves 'ok' when it starts, or why it could not.
export async function speakLines(lines: string[], lang: SpeakLang, onEnd: () => void): Promise<'ok' | 'no_voice' | 'unsupported'> {
  if (!canSpeak()) return 'unsupported';
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = await voiceFor(lang);
  if (!voice) return 'no_voice';
  const pieces = lines.flatMap((l) => (l.length > 180 ? l.split(/(?<=[.!?।])\s+/) : [l])).filter(Boolean);
  if (!pieces.length) { onEnd(); return 'ok'; }
  pieces.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.95;
    if (i === pieces.length - 1) { u.onend = onEnd; u.onerror = onEnd; }
    synth.speak(u);
  });
  return 'ok';
}

export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel(); };
