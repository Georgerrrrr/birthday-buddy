import type { CSSProperties } from "react";

const COLORS = ["var(--color-accent)", "#ffc857", "#7bd389", "#6ec3ff", "#ff7aa8", "#b78bff"];

/** A short burst of falling confetti. Pure CSS, so it costs nothing after it ends. */
export function Confetti({ pieces = 60 }: { pieces?: number }) {
  return (
    <div aria-hidden>
      {Array.from({ length: pieces }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; // stable pseudo-random, same on server and client
          return x - Math.floor(x);
        };
        const style = {
          left: `${r(1) * 100}vw`,
          width: `${6 + r(2) * 6}px`,
          height: `${8 + r(3) * 8}px`,
          background: COLORS[i % COLORS.length],
          borderRadius: i % 3 === 0 ? "999px" : "2px",
          "--dx": `${(r(4) - 0.5) * 160}px`,
          "--rot": `${(r(5) - 0.5) * 1080}deg`,
          "--dur": `${1.8 + r(6) * 1.6}s`,
          "--delay": `${r(7) * 0.5}s`,
        } as CSSProperties;
        return <span key={i} className="confetti-piece" style={style} />;
      })}
    </div>
  );
}
