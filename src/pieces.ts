export const names = [
  'Livre',
  'Agente secreto',
  'Soldado',
  'Cabo',
  'Sargento',
  'Subtenente',
  'Tenente',
  'Capitão',
  'Major',
  'Coronel',
  'General',
  'Prisioneiro',
  'Mina',
];
export const nameOf = (rank: number) =>
  rank === -1 ? 'Inimigo oculto' : rank === -2 ? 'Área bloqueada' : names[rank];

export const uniforms = {
  BR: 'Brasil',
  US: 'Estados Unidos',
  RU: 'Rússia',
  CN: 'China',
  KR: 'Coreia do Sul',
} as const;
export type Uniform = keyof typeof uniforms;
export const countries = Object.keys(uniforms) as Uniform[];
export function token(rank: number, uniform: Uniform = 'BR') {
  if (rank === -1)
    return '<span class="token enemy"><svg viewBox="0 0 32 36" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M16 2 3 6v11q1 10 13 17 12-7 13-17V6Z"/><path d="m16 8 2.4 6 6.6.3-5.1 4.3 1.6 6.4-5.5-3.6-5.5 3.6 1.6-6.4L7 14.3l6.6-.3Z"/></svg></span>';
  if (!Number.isInteger(rank) || rank < 1 || rank > 12) return '';
  const label = rank === 11 ? 'P' : rank === 12 ? 'M' : rank;
  const col = (rank - 1) % 4,
    row = Math.floor((rank - 1) / 4);
  return `<span class="token portrait ${rank >= 11 ? 'special' : ''}" data-country="${countries.includes(uniform) ? uniform : 'BR'}" style="--x:${(col * 100) / 3}%;--y:${row * 50}%"><b>${label}</b></span>`;
}
