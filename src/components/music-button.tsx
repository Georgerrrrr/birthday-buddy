"use client";

import { Music, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/client";
import type { Tune } from "@/lib/music-engine";

const KEY = "bb-music";
const sub = (cb: () => void) => {
  window.addEventListener("bb-music", cb);
  return () => window.removeEventListener("bb-music", cb);
};

/** Gentle background music. On unless the person turned it off on this device; starts at the first tap (browsers need one). */
export function MusicButton() {
  const t = useT();
  const wanted = useSyncExternalStore(sub, () => localStorage.getItem(KEY) !== "off", () => false);
  const [playing, setPlaying] = useState(false);
  const tune = useRef<Tune | null>(null);

  const start = async () => {
    if (!tune.current) tune.current = new (await import("@/lib/music-engine")).Tune();
    await tune.current.play();
    setPlaying(true);
  };

  useEffect(() => {
    if (!wanted) return;
    const kick = () => {
      if (localStorage.getItem(KEY) !== "off") void start();
    };
    window.addEventListener("pointerdown", kick, { once: true });
    window.addEventListener("keydown", kick, { once: true });
    const onHide = () => {
      if (document.hidden) tune.current?.pause();
      else if (localStorage.getItem(KEY) !== "off" && tune.current) void tune.current.play();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [wanted]);

  const on = wanted && playing;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t.ui.musicStop : t.ui.musicPlay}
      title={on ? t.ui.musicStop : t.ui.musicPlay}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => {
        if (on) {
          localStorage.setItem(KEY, "off");
          tune.current?.pause();
          setPlaying(false);
        } else {
          localStorage.setItem(KEY, "on");
          void start();
        }
        window.dispatchEvent(new Event("bb-music"));
      }}
      className={`flex h-11 w-11 items-center justify-center rounded-full border transition hover:border-accent ${on ? "border-accent bg-soft text-on-soft" : "border-line bg-surface text-ink"}`}
    >
      {on ? <Music size={20} aria-hidden className="animate-pulse" /> : <VolumeX size={20} aria-hidden />}
    </button>
  );
}
