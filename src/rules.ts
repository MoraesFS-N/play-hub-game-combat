export const BOARD_SIZE = 10;
export const COUNTS = [1, 8, 5, 4, 4, 4, 3, 2, 1, 1, 1, 6] as const;
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 'PRISONER' | 'MINE';
export type Side = 'green' | 'black';
export type Cell = { row: number; col: number };
export type Piece = { id: string; rank: Rank; cell: Cell; side: Side; revealed: boolean };
export type CombatState = {
  revision: number;
  turn: Side;
  phase: 'SETUP' | 'PLAYING' | 'FINISHED';
  pieces: Piece[];
  winner?: Side;
  last?: { attacker: Side; from: Cell; to: Cell; result: 'MOVE' | 'WIN' | 'LOSE' | 'TIE' | 'FLAG' };
};
const countFor = (rank: Rank) => (rank === 'PRISONER' ? 1 : rank === 'MINE' ? 6 : COUNTS[Number(rank) - 1]);
export const initialRanks = () =>
  Array.from({ length: 12 }, (_, i) => Array(countFor((i + 1) as Rank)).fill(i + 1)).flat() as Rank[];
export function place(side: Side, placements: Piece[], all: Piece[]): void {
  const expected = initialRanks(),
    actual = placements.map((p) => p.rank);
  if (
    placements.length !== 40 ||
    expected.some(
      (rank) => actual.filter((r) => r === rank).length !== expected.filter((r) => r === rank).length,
    )
  )
    throw Error('A escalação deve conter exatamente 40 peças da lista.');
  const used = new Set(all.map((p) => key(p.cell)));
  for (const p of placements) {
    if (
      p.side !== side ||
      p.cell.row < 0 ||
      p.cell.row >= 4 ||
      p.cell.col < 0 ||
      p.cell.col >= 10 ||
      used.has(key(p.cell))
    )
      throw Error('Posição inválida.');
    used.add(key(p.cell));
  }
}
export const key = (c: Cell) => c.row + ',' + c.col;
export function move(state: CombatState, side: Side, from: Cell, to: Cell) {
  if (state.phase !== 'PLAYING' || state.turn !== side) throw Error('Aguarde o seu turno.');
  const p = state.pieces.find((x) => x.side === side && key(x.cell) === key(from));
  if (!p || p.rank === 'MINE' || p.rank === 'PRISONER') throw Error('Esta peça não pode se mover.');
  const target = state.pieces.find((x) => x.side !== side && key(x.cell) === key(to));
  if (state.pieces.some((x) => key(x.cell) === key(to) && x.side === side)) throw Error('Casa ocupada.');
  const dist = Math.abs(from.row - to.row) + Math.abs(from.col - to.col);
  if (p.rank === 2 ? dist < 1 : dist !== 1) throw Error('Movimento inválido.');
  if (target) {
    if (target.rank === 'PRISONER') {
      state.phase = 'FINISHED';
      state.winner = side;
      target.revealed = true;
      state.pieces = state.pieces.filter((x) => x.id !== target.id);
      state.last = { attacker: side, from, to, result: 'FLAG' };
    } else if (target.rank === 'MINE') {
      const result = p.rank === 4 ? 'WIN' : 'LOSE';
      state.pieces = state.pieces.filter((x) => x.id !== p.id && x.id !== target.id);
      state.last = { attacker: side, from, to, result };
    } else {
      const result = p.rank > target.rank ? 'WIN' : p.rank < target.rank ? 'LOSE' : 'TIE';
      state.pieces = state.pieces.filter(
        (x) =>
          !(x.id === p.id && result === 'LOSE') &&
          !(x.id === target.id && result === 'WIN') &&
          !(x.id === p.id && result === 'TIE') &&
          !(x.id === target.id && result === 'TIE'),
      );
      if (result === 'WIN') p.cell = to;
      target.revealed = true;
      if (result === 'LOSE' || result === 'TIE') p.revealed = true;
      state.last = { attacker: side, from, to, result };
    }
  } else {
    p.cell = to;
    state.last = { attacker: side, from, to, result: 'MOVE' };
  }
  if (state.phase !== 'FINISHED') state.turn = side === 'green' ? 'black' : 'green';
  state.revision++;
}
