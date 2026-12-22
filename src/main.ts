import { isGameManifest, readBridgeMessage, sendBridgeMessage } from '@play-hub/game-sdk';
import { BOARD_SIZE, initialRanks, type Rank, type Side, type Piece, type Cell, key } from './rules';
import { icons } from './pieces';
import './style.css';
const root = document.querySelector<HTMLElement>('#app')!;
let requestId = '',
  matchId = '',
  ticket = '',
  side: Side = 'green',
  scene = 'setup',
  selected: string | null = null;
let state: {
  revision: number;
  turn: Side;
  phase: string;
  pieces: Piece[];
  winner?: Side;
  last?: { attacker: Side; from: Cell; to: Cell; result: string };
} = { revision: 0, turn: 'green', phase: 'SETUP', pieces: [] };
const draft = initialRanks().map((rank, i) => ({
  id: 'p' + i,
  rank,
  cell: { row: Math.floor(i / 10), col: i % 10 },
  side: 'green' as Side,
  revealed: false,
}));
function send(type: 'GAME_READY' | 'GAME_INITIALIZED', payload: Record<string, never> = {}) {
  sendBridgeMessage(window.parent, location.origin, { protocolVersion: 1, type, requestId, payload });
}
function render() {
  const placing = state.phase === 'SETUP',
    myTurn = state.turn === side;
  root.innerHTML = `<section class="game"><header><div><span class="eyebrow">ESTRATÉGIA · 2 JOGADORES</span><h1>Combate</h1></div><span class="phase">${placing ? 'Posicione sua tropa' : state.phase === 'FINISHED' ? 'Missão concluída' : myTurn ? 'Sua jogada' : 'Vez do adversário'}</span></header>
<div class="brief"><strong>${state.phase === 'FINISHED' ? (state.winner === side ? 'Prisioneiro resgatado!' : 'Missão perdida') : placing ? 'Monte seu exército' : 'Resgate o prisioneiro inimigo'}</strong><span>${placing ? 'Distribua exatamente 40 peças nas quatro primeiras fileiras.' : 'A bandeira adversária está oculta. Explore o terreno e proteja seu prisioneiro.'}</span></div>
<div class="arena"><div class="board" role="grid" aria-label="Campo de batalha 10 por 10">${Array.from(
    { length: 100 },
    (_, i) => {
      const c = { row: Math.floor(i / 10), col: i % 10 };
      const lake = [22, 23, 26, 27, 72, 73, 76, 77].includes(i);
      const ps = (placing ? draft : state.pieces).filter((p) => key(p.cell) === key(c));
      return `<button role="gridcell" aria-label="${String.fromCharCode(65 + c.col)}${c.row + 1}${lake ? ', lago' : ''}" class="cell ${lake ? 'lake' : ''} ${selected && ps.some((p) => p.id === selected) ? 'chosen' : ''}" data-i="${i}" ${lake ? 'disabled' : ''}>${ps.map((p) => `<span class="piece ${p.side} ${p.revealed || (placing && p.side === side) ? 'shown' : ''}" title="${p.revealed || placing ? 'Força ' + p.rank : 'Peça oculta'}">${icons[p.rank] ?? '⚑'}</span>`).join('')}</button>`;
    },
  ).join('')}</div>
<aside class="roster"><h2>${placing ? 'Sua tropa' : 'Objetivo'}</h2>${placing ? '<p>Selecione uma peça e depois escolha uma casa livre.</p>' : '<p>Peças móveis <b>' + state.pieces.filter((p) => p.side === side && p.rank !== 'MINE' && p.rank !== 'PRISONER').length + '</b></p><p>Deslocamento ortogonal. O soldado percorre várias casas livres.</p><p>Empate remove as duas peças.</p>'}<div class="key"><span>◆ Comando</span><span>⬟ Infantaria</span><span>● Engenheiro</span><span>✦ General</span><span>⚑ Prisioneiro</span></div>${placing ? '<button class="start" disabled>Confirmar tropa</button>' : ''}</aside></div>
<footer><span>Turnos alternados</span><span>Rios e lagos são intransponíveis</span><button class="leave">Sair da partida</button></footer></section>`;
  root
    .querySelectorAll<HTMLButtonElement>('.cell')
    .forEach((b) => (b.onclick = () => choose(Number(b.dataset.i))));
  root.querySelector('.start')?.addEventListener('click', () => void commitSetup());
  root
    .querySelector('.leave')
    ?.addEventListener('click', () =>
      window.parent.postMessage(
        { protocolVersion: 1, type: 'GAME_EXIT_REQUESTED', requestId, payload: {} },
        location.origin,
      ),
    );
}
function choose(i: number) {
  const cell = { row: Math.floor(i / 10), col: i % 10 },
    mine = (state.phase === 'SETUP' ? draft : state.pieces).find(
      (p) => p.side === side && key(p.cell) === key(cell),
    );
  if (scene === 'setup') {
    if (mine) {
      selected = mine.id;
      render();
      return;
    }
    if (!selected) return;
    const p = draft.find((x) => x.id === selected)!;
    if (
      cell.row >= 4 ||
      draft.some((x) => x.id !== p.id && key(x.cell) === key(cell)) ||
      [22, 23, 26, 27, 72, 73, 76, 77].includes(i)
    )
      return;
    p.cell = cell;
    selected = null;
    render();
    return;
  }
  if (state.turn !== side) return;
  if (mine) {
    selected = mine.id;
    render();
    return;
  }
  if (!selected) return;
  const piece = state.pieces.find((p) => p.id === selected)!;
  const from = piece.cell;
  selected = null;
  void action('MOVE', { from, to: cell });
}
async function action(type: string, payload: unknown) {
  const csrf = await fetch('/api/auth/csrf', { credentials: 'same-origin' }).then((r) => r.json());
  const r = await fetch('/api/combat/matches/' + matchId + '/commands', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { [csrf.headerName]: csrf.token, 'Content-Type': 'application/json', 'X-Game-Ticket': ticket },
    body: JSON.stringify({
      commandId: crypto.randomUUID(),
      expectedRevision: state.revision,
      type,
      ...(payload as object),
    }),
  });
  if (!r.ok) {
    root.querySelector('.phase')!.textContent = 'Sincronizando partida…';
    return;
  }
  state = await r.json();
  render();
}
async function commitSetup() {
  await action('PLACE_ARMY', { pieces: draft.map(({ id, rank, cell }) => ({ id, rank, cell })) });
}
async function bootstrap() {
  const manifest = await fetch('./game.json').then((r) => r.json());
  if (!isGameManifest(manifest) || manifest.id !== 'combat') throw Error('Manifesto inválido');
  if (window.parent === window) {
    scene = 'setup';
    render();
    return;
  }
  window.addEventListener('message', async (event) => {
    const value = readBridgeMessage(event, location.origin, window.parent);
    if (!value || value.type !== 'PLATFORM_INIT' || value.requestId !== requestId || scene !== 'setup')
      return;
    matchId = value.payload.matchId;
    ticket = value.payload.ticket;
    side = value.payload.playerId === 'player-1' ? 'green' : 'black';
    const res = await fetch('/api/combat/matches/' + matchId, {
      headers: { 'X-Game-Ticket': ticket },
      credentials: 'same-origin',
    });
    if (!res.ok) return;
    state = await res.json();
    scene = state.phase === 'SETUP' ? 'setup' : 'play';
    render();
    send('GAME_INITIALIZED');
  });
  requestId = crypto.randomUUID();
  send('GAME_READY');
}
void bootstrap().catch(() => {
  root.innerHTML = '<p>Não foi possível iniciar o jogo.</p>';
});
render();
