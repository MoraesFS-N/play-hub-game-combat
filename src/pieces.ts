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
export const nameOf = (rank: number) => (rank === -1 ? 'Inimigo oculto' : rank === -2 ? 'Lago' : names[rank]);
const star = '<path d="M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/>';
const shapes = [
  '',
  '<path d="M2 10h20l-5-8-5 2-5-2ZM3 12l8 2h2l8-2-2 7h-5l-2-3-2 3H5Z"/>',
  ...Array.from({ length: 4 }, (_, i) =>
    Array.from(
      { length: i + 1 },
      (_, j) => '<path transform="translate(0 ' + (8 - i * 2 + j * 4) + ')" d="M2 6L12 0l10 6v3L12 3 2 9Z"/>',
    ).join(''),
  ),
  ...Array.from({ length: 3 }, (_, i) =>
    Array.from(
      { length: i + 1 },
      (_, j) => '<rect x="' + (10 - i * 3 + j * 6) + '" y="3" width="4" height="18"/>',
    ).join(''),
  ),
  '<path d="M12 1l9 11-9 11-9-11Zm0 5-5 6 5 6 5-6Z" fill-rule="evenodd"/>',
  star,
  '<circle cx="12" cy="7" r="5"/><path d="M3 22v-4q9-10 18 0v4Z"/>',
  '<circle cx="12" cy="12" r="7"/><path stroke="currentColor" stroke-width="2" d="M12 1v22M1 12h22M4 4l16 16M20 4 4 20"/>',
];
export function token(rank: number) {
  if (rank === 0 || rank === -2) return '';
  const hidden = rank === -1;
  return (
    '<span class="token ' +
    (hidden ? 'enemy' : rank > 10 ? 'special' : rank >= 9 ? 'officer' : '') +
    '"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    (hidden
      ? '<path d="M12 2L3 6v8l9 8 9-8V6ZM12 5l6 3v5l-6 5-6-5V8Z" fill-rule="evenodd"/>'
      : shapes[rank]) +
    '</svg>' +
    (hidden ? '' : '<b>' + (rank === 11 ? 'P' : rank === 12 ? 'M' : rank) + '</b>') +
    '</span>'
  );
}
