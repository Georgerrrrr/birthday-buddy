"use client";

import { useEffect } from "react";

/** When a reminder arrives while the site is open, play a short bright chime and buzz. */
export function PushChime() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type !== "bb-chime") return;
      navigator.vibrate?.([300, 100, 300, 100, 500]);
      try {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AC();
        const now = ctx.currentTime;
        [784, 988, 1175, 1568].forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "triangle";
          o.frequency.value = f;
          g.gain.setValueAtTime(0, now + i * 0.13);
          g.gain.linearRampToValueAtTime(0.22, now + i * 0.13 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.13 + 0.9);
          o.connect(g).connect(ctx.destination);
          o.start(now + i * 0.13);
          o.stop(now + i * 0.13 + 1);
        });
        window.setTimeout(() => void ctx.close(), 2200);
      } catch {
        /* the browser may block sound until the first tap: the notification still shows */
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, []);
  return null;
}
