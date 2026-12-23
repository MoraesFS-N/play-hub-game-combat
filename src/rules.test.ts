import { it, expect } from 'vitest';
import { initialRanks, shuffle, setupBoard, openingMoves } from './rules';
it('preserva o inventário ao reorganizar', () => {
  const army = initialRanks();
  shuffle(army);
  expect(army.sort((a, b) => a - b)).toEqual(initialRanks());
  expect(army.filter((x) => x === 12)).toHaveLength(6);
});
it('posiciona somente nas linhas inferiores e reserva as áreas bloqueadas', () => {
  const board = setupBoard(initialRanks());
  expect(board.slice(60)).toEqual(initialRanks());
  expect(board.filter((x) => x === -2)).toHaveLength(8);
  expect(board.slice(0, 40).every((x) => x === -1)).toBe(true);
});
it('sugere somente avanços possíveis da formação inicial', () => {
  const board = setupBoard(initialRanks());
  expect(openingMoves(board, 60)).toEqual([50]);
  expect(openingMoves(board, 61)).toEqual([51, 41]);
  expect(openingMoves(board, 62)).toEqual([]);
  expect(openingMoves(board, 70)).toEqual([]);
  for (const rank of [11, 12]) {
    board[60] = rank;
    expect(openingMoves(board, 60)).toEqual([]);
  }
});
