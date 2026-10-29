import { useEffect, useRef, useState } from "react";

/** Optional device narration. Captions remain the complete alternative. */
export default function useStepNarration(caption: string) {
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(false);
  const speaking = useRef(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const update = () =>
      setAvailable(window.speechSynthesis.getVoices().length > 0);
    update();
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () =>
      window.speechSynthesis.removeEventListener("voiceschanged", update);
  }, []);
  useEffect(() => {
    if (!available || !enabled || !caption) return;
    const speech = window.speechSynthesis;
    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(caption);
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    const voices = speech.getVoices();
    utterance.voice =
      voices.find(
        (voice) => voice.localService && voice.lang.startsWith("en"),
      ) ??
      voices.find((voice) => voice.lang.startsWith("en")) ??
      null;
    speaking.current = true;
    speech.speak(utterance);
    return () => {
      if (speaking.current) speech.cancel();
      speaking.current = false;
    };
  }, [available, enabled, caption]);
  return { available, enabled, toggle: () => setEnabled((value) => !value) };
}
