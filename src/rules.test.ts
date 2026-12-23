import { it, expect } from 'vitest';
import { initialRanks, shuffle, setupBoard } from './rules';
it('preserva o inventário ao reorganizar', () => {
  const army = initialRanks();
  shuffle(army);
  expect(army.sort((a, b) => a - b)).toEqual(initialRanks());
  expect(army.filter((x) => x === 12)).toHaveLength(6);
});
it('posiciona somente nas linhas inferiores e reserva as áreas rochosas', () => {
  const board = setupBoard(initialRanks());
  expect(board.slice(60)).toEqual(initialRanks());
  expect(board.filter((x) => x === -2)).toHaveLength(8);
  expect(board.slice(0, 40).every((x) => x === -1)).toBe(true);
});
