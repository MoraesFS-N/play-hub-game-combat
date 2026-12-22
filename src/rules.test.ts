import { it, expect } from 'vitest';
import { initialRanks, move, type CombatState, type Piece } from './rules';
it('prepara composição exata com 40 peças', () => expect(initialRanks()).toHaveLength(40));
it('soldado percorre várias casas sem saltar peças', () => {
  const pieces: Piece[] = [
    { id: 's', rank: 2, cell: { row: 0, col: 0 }, side: 'green', revealed: false },
    { id: 'e', rank: 3, cell: { row: 0, col: 4 }, side: 'black', revealed: false },
  ];
  const state: CombatState = { revision: 0, turn: 'green', phase: 'PLAYING', pieces };
  move(state, 'green', { row: 0, col: 0 }, { row: 0, col: 3 });
  expect(pieces[0].cell).toEqual({ row: 0, col: 3 });
  expect(state.turn).toBe('black');
});
