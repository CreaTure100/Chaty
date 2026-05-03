import { useState, useCallback, useRef, useEffect } from 'react';

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speed, setSpeed] = useState(() => {
    const saved = localStorage.getItem('chaty-speed');
    return saved ? parseFloat(saved) : 1.0;
  });
  const utterRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('chaty-speed', String(speed));
  }, [speed]);

  const speak = useCallback((text) => {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = speed;
    utter.lang = 'en-US';

    // Try to pick an English US voice
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find(
      (v) => v.lang === 'en-US' && v.name.toLowerCase().includes('female')
    ) || voices.find((v) => v.lang === 'en-US') || voices.find((v) => v.lang.startsWith('en'));
    if (enVoice) utter.voice = enVoice;

    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);

    utterRef.current = utter;
    window.speechSynthesis.speak(utter);
  }, [speed]);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  return { speak, stop, isSpeaking, speed, setSpeed };
}
