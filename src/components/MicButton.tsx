"use client";

import { useEffect, useRef, useState } from "react";

// Talk to log (3.27): the browser's own speech-to-text. Free and on-device where the browser supports it;
// the button hides where it doesn't.
export type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

export function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** A mic button that adds what you say to a text box. */
export function MicButton({ onText, label = "Speak", icon }: { onText: (text: string) => void; label?: string; icon?: boolean /* round outline mic, no words */ }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    setSupported(!!getRecognition());
    return () => rec.current?.stop();
  }, []);

  if (!supported) return null;

  const toggle = () => {
    if (listening) { rec.current?.stop(); return; }
    const R = getRecognition();
    if (!R) return;
    const r = new R();
    r.lang = navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) onTextRef.current(res[0].transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    r.onerror = (e) => {
      setListening(false);
      setError(e.error === "not-allowed" ? "Allow the microphone to talk to log." : e.error === "no-speech" ? "" : "Couldn't hear that. Try again.");
    };
    setError("");
    rec.current = r;
    r.start();
    setListening(true);
  };

  if (icon) return (
    <button type="button" className={`mic-ic ${listening ? "on" : ""}`} aria-label={listening ? "Stop listening" : label} aria-pressed={listening} onClick={toggle}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" /></svg>
    </button>
  );
  return (
    <span className="row" style={{ gap: 8 }}>
      <button
        type="button"
        className="btn small"
        style={listening ? { background: "#3a1512", color: "#ff8a5c" } : undefined}
        aria-pressed={listening}
        onClick={toggle}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" />
        </svg>
        {listening ? "Listening… tap to stop" : label}
      </button>
      {error && <span className="small error">{error}</span>}
    </span>
  );
}
