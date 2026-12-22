import type { Rank } from './rules';
export const icons: Record<Rank, string> = {
  1: '◇',
  2: '•',
  3: '⬟',
  4: '⬟',
  5: '⬟',
  6: '◆',
  7: '◆',
  8: '◆',
  9: '✦',
  10: '♛',
  PRISONER: '⚑',
  MINE: '✹',
};
export const names: Record<Rank, string> = {
  1: 'Agente secreto',
  2: 'Soldado',
  3: 'Cabo',
  4: 'Sargento',
  5: 'Subtenente',
  6: 'Tenente',
  7: 'Capitão',
  8: 'Major',
  9: 'Coronel',
  10: 'General',
  PRISONER: 'Prisioneiro',
  MINE: 'Mina terrestre',
};
