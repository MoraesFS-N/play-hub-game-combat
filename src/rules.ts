import type { Uniform } from './pieces';
export const counts = [0, 1, 8, 5, 4, 4, 4, 3, 2, 1, 1, 1, 6];
export const initialRanks = () => counts.flatMap((n, i) => Array<number>(n).fill(i));
export function shuffle(army: number[]) {
  for (let i = army.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [army[i], army[j]] = [army[j], army[i]];
  }
}
export type Duel = { attacker: number; defender: number; seat: number; result: 'WIN' | 'LOSS' | 'TIE' };
export type Match = {
  id: string;
  playerId: string;
  revision: number;
  botMove?: { from: number; to: number } | null;
  state: {
    phase: 'SETUP' | 'PLAYING' | 'FINISHED';
    ready: boolean;
    uniform?: Uniform;
    opponentUniform?: Uniform | null;
    myTurn: boolean;
    board: number[];
    moves: Record<number, number[]>;
    won: boolean | null;
    reason: string | null;
    duel: Duel | null;
  };
};
export function setupBoard(army: number[]) {
  return Array.from({ length: 100 }, (_, i) =>
    i >= 60 ? army[i - 60] : [42, 43, 46, 47, 52, 53, 56, 57].includes(i) ? -2 : i < 40 ? -1 : 0,
  );
}

// With all four ranks filled, only the front row can advance into the neutral strip.
// This is a formation hint only. During play the server supplies every destination.
export function openingMoves(board: number[], from: number): number[] {
  const rank = board[from];
  if (from < 60 || from >= 70 || rank < 1 || rank > 10 || board[from - 10] !== 0) return [];
  return rank === 2 && board[from - 20] === 0 ? [from - 10, from - 20] : [from - 10];
}
