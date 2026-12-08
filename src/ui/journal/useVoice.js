// Voice → editable text using the browser's Web Speech API.
// Falls back gracefully (supported=false) — text input always works.
import { useEffect, useRef, useState } from 'react';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export function useVoice(onText) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const rec = useRef(null);
  const base = useRef('');
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => () => rec.current?.abort?.(), []);

  const start = (currentText = '') => {
    if (!SR) return;
    setError(null);
    const r = new SR();
    r.lang = navigator.language || 'en-US';
    r.interimResults = true;
    r.continuous = true;
    base.current = currentText ? `${currentText.trim()} ` : '';
    r.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      cb.current((base.current + text).replace(/\s+/g, ' '));
    };
    r.onerror = (e) => {
      setError(e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? 'Microphone access was blocked. You can allow it in your browser settings, or type instead.'
        : e.error === 'no-speech' ? 'I didn’t catch that — try again or type instead.' : 'Voice input stopped. You can keep typing.');
      setListening(false);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };
  const stop = () => { rec.current?.stop(); setListening(false); };

  return { supported: Boolean(SR), listening, error, start, stop };
}

const KEY = 'mimo-mic-explained';
export const micExplained = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
export const setMicExplained = () => { try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ } };
