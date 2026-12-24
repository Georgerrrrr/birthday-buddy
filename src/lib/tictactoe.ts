// Tic-tac-toe for two friends. Board is 9 chars: "x", "o" or "-".
export const EMPTY_BOARD = "---------";
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function winnerMark(board: string): "x" | "o" | null {
  for (const [a, b, c] of LINES) {
    if (board[a] !== "-" && board[a] === board[b] && board[a] === board[c]) return board[a] as "x" | "o";
  }
  return null;
}

export const isFull = (board: string) => !board.includes("-");

/** Places a mark; returns null when the move is not allowed. */
export function applyMove(board: string, cell: number, mark: "x" | "o"): string | null {
  if (board.length !== 9 || !Number.isInteger(cell) || cell < 0 || cell > 8 || board[cell] !== "-") return null;
  return board.slice(0, cell) + mark + board.slice(cell + 1);
}

/** The cells of the winning line, for highlighting. */
export function winningLine(board: string): number[] {
  for (const l of LINES) if (board[l[0]] !== "-" && board[l[0]] === board[l[1]] && board[l[0]] === board[l[2]]) return l;
  return [];
}
