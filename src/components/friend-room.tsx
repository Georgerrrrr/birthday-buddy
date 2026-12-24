"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { blockFriendAction, playFriendMove, sendFriendMessage, startFriendGame } from "@/app/actions/friends";
import { friendsDicts } from "@/lib/i18n/friends";
import { useLocale } from "@/lib/i18n/client";
import { winningLine } from "@/lib/tictactoe";

type Msg = { id: number; mine: boolean; body: string; at: number };
type Game = { id: number; board: string; status: "playing" | "won" | "draw"; myTurn: boolean; iAmX: boolean; won: boolean; lost: boolean };
type State = { messages: Msg[]; game: Game | null; score: { me: number; them: number } };

export function FriendRoom({ friendId, friendName }: { friendId: number; friendName: string }) {
  const f = friendsDicts[useLocale()];
  const [state, setState] = useState<State | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const count = useRef(0);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/friends/${friendId}`, { cache: "no-store" });
      if (r.ok) setState(await r.json());
      else if (r.status === 404 || r.status === 401) window.location.href = "/friends";
    } catch {
      /* offline: try again on the next tick */
    }
  }, [friendId]);

  useEffect(() => {
    void load();
    const t = setInterval(() => { if (!document.hidden) void load(); }, 3000);
    const vis = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [load]);

  useEffect(() => {
    const n = state?.messages.length ?? 0;
    if (n !== count.current) { count.current = n; endRef.current?.scrollIntoView({ block: "nearest" }); }
  }, [state]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setText("");
    await sendFriendMessage(friendId, body);
    await load();
    setBusy(false);
  }

  async function move(cell: number) {
    const g = state?.game;
    if (!g || g.status !== "playing" || !g.myTurn || g.board[cell] !== "-") return;
    // show the move at once, the server confirms on the next load
    const mark = g.iAmX ? "x" : "o";
    setState({ ...state!, game: { ...g, board: g.board.slice(0, cell) + mark + g.board.slice(cell + 1), myTurn: false } });
    await playFriendMove(friendId, g.id, cell);
    await load();
  }

  async function newGame() {
    await startFriendGame(friendId);
    await load();
  }

  const g = state?.game;
  const line = g ? winningLine(g.board) : [];
  const status = !g ? "" : g.status === "won" ? (g.won ? f.youWon : f.youLost(friendName)) : g.status === "draw" ? f.draw : g.myTurn ? f.yourTurn : f.theirTurn(friendName);

  return (
    <div className="space-y-5">
      <section className="card" aria-label={f.gameTitle}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{f.gameTitle}</h2>
          {state && (state.score.me > 0 || state.score.them > 0) && <span className="pill">{f.scoreLine(state.score.me, state.score.them, friendName)}</span>}
        </div>
        {!g ? (
          <>
            <p className="mt-1 text-sm text-muted">{f.gameLead}</p>
            <button onClick={newGame} className="btn-primary mt-4">{f.startGame}</button>
          </>
        ) : (
          <>
            <p className={`mt-1 text-sm font-bold ${g.status === "playing" && g.myTurn ? "text-accent" : "text-muted"}`} role="status">{status}</p>
            <div className="mx-auto mt-3 grid w-full max-w-[280px] grid-cols-3 gap-2">
              {Array.from(g.board).map((c, i) => (
                <button
                  key={i}
                  onClick={() => move(i)}
                  disabled={c !== "-" || g.status !== "playing" || !g.myTurn}
                  aria-label={`${i + 1}${c === "-" ? "" : ` ${c === "x" ? "X" : "O"}`}`}
                  className={`flex aspect-square items-center justify-center rounded-2xl border text-4xl font-extrabold transition ${line.includes(i) ? "border-accent bg-accent text-on-accent" : "border-line bg-soft text-on-soft"} ${c === "-" && g.status === "playing" && g.myTurn ? "hover:border-accent" : ""}`}
                >
                  {c === "x" ? "✕" : c === "o" ? "○" : ""}
                </button>
              ))}
            </div>
            {g.status !== "playing" && <button onClick={newGame} className="btn-primary mt-4">{f.newGame}</button>}
          </>
        )}
      </section>

      <section className="card !p-0 overflow-hidden" aria-label={f.chat}>
        <h2 className="px-5 pt-4 text-lg font-extrabold">{f.chat}</h2>
        <div className="mt-2 max-h-[360px] min-h-[120px] space-y-2 overflow-y-auto px-4 pb-2" aria-live="polite">
          {state && state.messages.length === 0 && <p className="py-6 text-center text-muted">{f.noMessages}</p>}
          {state?.messages.map((m) => (
            <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
              <p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 ${m.mine ? "bg-accent text-on-accent" : "bg-soft text-on-soft"}`}>{m.body}</p>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={f.typeHere} aria-label={f.typeHere} autoComplete="off" />
          <button className="btn-primary shrink-0" disabled={busy || !text.trim()}>{f.send}</button>
        </form>
      </section>

      <p className="text-center text-xs text-muted">{f.safe}</p>
      <form
        action={blockFriendAction.bind(null, friendId)}
        onSubmit={(e) => { if (!window.confirm(f.blockAsk)) e.preventDefault(); }}
        className="text-center"
      >
        <button className="text-sm font-bold text-red-600 underline">{f.block}</button>
      </form>
    </div>
  );
}
