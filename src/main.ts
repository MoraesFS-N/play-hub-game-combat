import { initialRanks, openingMoves, setupBoard, shuffle, type Match, type Duel } from './rules';
import { nameOf, token, names, uniforms, countries, type Uniform } from './pieces';
import { connect, read, command, leave, practice } from './bridge';
import './style.css';
const root = document.querySelector<HTMLElement>('#app')!;
const preview = window === parent;
let match: Match | undefined,
  selected: number | null = null,
  tilted = true,
  busy = false,
  error = '',
  duel: Duel | null = null;
let uniform: Uniform = 'BR';
const army = initialRanks();
shuffle(army);
const coord = (i: number) => String.fromCharCode(65 + (i % 10)) + (10 - Math.floor(i / 10));
function accept(next: Match) {
  if (match && next.revision <= match.revision) return;
  if (next.state.ready && next.state.uniform) uniform = next.state.uniform;
  const previous = match;
  if (practice && previous && next.state.phase === 'SETUP') shuffle(army);
  if (practice && next.state.phase === 'PLAYING' && !next.state.myTurn) {
    window.setTimeout(
      () => {
        if (match === next) void sync({ type: 'BOT_TURN' });
      },
      next.state.duel ? 2900 : 900,
    );
  }
  if (!previous || !next.state.duel) match = next;
  selected = null;
  if (previous && next.state.duel) {
    duel = next.state.duel;
    window.setTimeout(() => {
      match = next;
      duel = null;
      render();
    }, 2000);
  }
}
async function sync(body?: object) {
  if (busy || duel) return;
  const before = match,
    oldError = error;
  busy = true;
  if (body) {
    error = '';
    render();
  }
  try {
    const result = body && match ? await command(match.revision, body) : await read();
    accept(result);
    if (!body && error.startsWith('Sem conexão')) error = '';
  } catch (e) {
    error =
      e instanceof Error && !(e instanceof TypeError) ? e.message : 'Sem conexão. Tentando sincronizar…';
    if (body)
      try {
        accept(await read());
      } catch {
        /* O próximo evento tentará novamente. */
      }
  } finally {
    busy = false;
    if (body || duel || match !== before || error !== oldError) render();
  }
}
function confrontation(d: Duel) {
  const attacking = match!.playerId === 'player-' + (d.seat + 1);
  const opponent = match!.state.opponentUniform ?? 'US';
  const result =
    d.defender === 11
      ? 'Prisioneiro resgatado'
      : d.defender === 12
        ? d.attacker === 3
          ? 'Mina desarmada'
          : 'Mina detonada'
        : d.result === 'TIE'
          ? 'Ambas as peças caíram'
          : (d.result === 'WIN') === attacking
            ? 'Você venceu o duelo'
            : 'Você perdeu o duelo';
  return (
    '<div class="overlay" role="status"><section><small>' +
    (attacking ? 'Seu ataque' : 'Sua defesa') +
    '</small><div class="versus">' +
    [d.attacker, d.defender]
      .map((r, i) => {
        const mine = (i === 0) === attacking;
        const country = mine ? uniform : opponent;
        return (
          '<div><small>' +
          (mine ? 'Você' : 'Rival') +
          ' · ' +
          country +
          '</small>' +
          token(r, country) +
          nameOf(r) +
          '</div>'
        );
      })
      .join(' × ') +
    '</div><h2>' +
    result +
    '</h2></section></div>'
  );
}
function render() {
  const s = match?.state;
  if (!preview && !s) {
    root.innerHTML = '<p role="status"></p>';
    root.firstElementChild!.textContent = error || 'Conectando ao campo…';
    return;
  }
  const setup = preview || (s?.phase === 'SETUP' && !s.ready),
    finished = s?.phase === 'FINISHED';
  const bot = match?.botMove;
  const board = setup ? setupBoard(army) : s!.board;
  let moves = selected === null ? [] : (s?.moves[selected] ?? []);
  const title = finished
    ? s.won
      ? 'Vitória'
      : 'Derrota'
    : setup
      ? 'Posicione sua tropa'
      : s?.phase === 'SETUP'
        ? 'Aguardando a outra tropa'
        : s?.myTurn
          ? 'Sua vez'
          : practice
            ? 'Computador pensando…'
            : 'Turno adversário';
  const hint = finished
    ? s.reason === 'RESCUE'
      ? 'O prisioneiro foi resgatado.'
      : 'Não há mais movimentos possíveis.'
    : setup
      ? 'Passe o mouse ou toque para prever a abertura. Selecione duas peças para trocá-las.'
      : s?.myTurn
        ? 'Passe o mouse ou toque em uma peça. Verde indica avanço e vermelho indica ataque.'
        : 'Aguarde a próxima jogada.';

  root.innerHTML = `<header><div><small>Operação &nbsp; / &nbsp; Selva</small><h1>Combate</h1></div><nav><button data-camera="1" aria-pressed="${tilted}">⏢ Inclinada</button><button data-camera="0" aria-pressed="${!tilted}">⊞ De cima</button></nav></header>
 <div class="layout"><section class="map ${tilted ? 'tilt' : ''}"><div class="board" aria-label="Campo de batalha">${board
   .map((rank, i) => {
     const label = coord(i) + ' · ' + nameOf(rank);
     const enabled = setup ? i >= 60 : s?.myTurn && (s.moves[i] || moves.includes(i));
     return `<button data-i="${i}" title="${label}" aria-label="${label}" aria-pressed="${selected === i}" class="cell ${bot?.from === i ? 'bot-from' : bot?.to === i ? 'bot-to' : ''} ${rank === -2 ? 'blocked' : ''} ${moves.includes(i) ? (rank === -1 ? 'attack' : 'target') : ''}" ${!enabled || busy || duel ? 'disabled' : ''}>${token(rank, uniform)}</button>`;
   })
   .join('')}</div></section>
 <aside><small>${preview ? 'Prévia local' : practice ? 'Treino · Computador' : finished ? 'Fim da missão' : setup ? 'Preparação' : 'Operação de resgate'}</small><h2 role="status">${title}</h2><p>${hint}</p>
 ${bot ? `<p class="last-move">Computador · ${coord(bot.from)} → ${coord(bot.to)}</p>` : ''}
 ${practice && finished ? '<button id="rematch" class="primary">Jogar novamente</button>' : ''}
 ${practice && error && s?.phase === 'PLAYING' && !s.myTurn ? '<button id="retry">Tentar novamente</button>' : ''}
 <strong role="alert"></strong>
 ${setup ? `<fieldset ${busy ? 'disabled' : ''}><legend>Exército · ${uniforms[uniform]}</legend><div class="armies">${countries.map((c) => `<button data-uniform="${c}" aria-label="${uniforms[c]}" title="${uniforms[c]}" aria-pressed="${c === uniform}">${token(2, c)}${c}</button>`).join('')}</div></fieldset>` : `<p class="identity">Você · ${uniforms[uniform]}${s?.opponentUniform ? ' &nbsp; / &nbsp; Rival · ' + uniforms[s.opponentUniform] : ''}</p>`}
 <div class="inspect" aria-live="polite"></div>
 ${setup ? `<div class="actions"><button id="shuffle">Embaralhar</button>${preview ? '<p>Entre pelo portal para jogar em dupla.</p>' : '<button class="primary" id="deploy">Confirmar tropa</button>'}</div>` : ''}
 <h3>Sua tropa <span>${board.filter((x) => x > 0).length} / 40</span></h3>
 <div class="roster">${names
   .slice(1)
   .map(
     (name, i) =>
       `<div>${token(i + 1, uniform)}${name}<strong>${board.filter((r) => r === i + 1).length}</strong></div>`,
   )
   .join('')}</div>
 <details><summary>Como jogar</summary><p>Resgate o prisioneiro ou deixe o rival sem movimentos. Mova uma casa na horizontal ou vertical. O Soldado atravessa várias casas livres em linha reta, mas só ataca de perto. Não repita o mesmo trajeto de ida e volta pela quarta vez seguida.</p><p>A força maior vence. Empates eliminam ambos. O Agente vence o General quando ataca. Só o Cabo sobrevive à mina. Minas e prisioneiro ficam imóveis. Casas hachuradas são bloqueadas.</p></details>
 ${preview ? '' : practice ? '<button id="leave">Voltar ao catálogo</button>' : '<button id="leave">Voltar à sala</button>'}</aside></div>${duel ? confrontation(duel) : ''}`;
  root.querySelector('[role=alert]')!.textContent = error;
  root.querySelectorAll<HTMLButtonElement>('.actions button').forEach((b) => (b.disabled = busy));
  root.querySelectorAll<HTMLButtonElement>('[data-uniform]').forEach(
    (button) =>
      (button.onclick = () => {
        uniform = button.dataset.uniform as Uniform;
        render();
        root
          .querySelector<HTMLButtonElement>('[data-uniform="' + uniform + '"]')
          ?.focus({ preventScroll: true });
      }),
  );
  root
    .querySelector('#deploy')
    ?.addEventListener('click', () => void sync({ type: 'PLACE_ARMY', army, uniform }));
  root.querySelector('#rematch')?.addEventListener('click', () => void sync({ type: 'REMATCH' }));
  root.querySelector('#retry')?.addEventListener('click', () => void sync({ type: 'BOT_TURN' }));
  root.querySelector('#leave')?.addEventListener('click', leave);
  root.querySelector('#shuffle')?.addEventListener('click', () => {
    shuffle(army);
    selected = null;
    render();
  });
  root.querySelectorAll<HTMLButtonElement>('[data-camera]').forEach(
    (b) =>
      (b.onclick = () => {
        tilted = b.dataset.camera === '1';
        root.querySelector('.map')!.classList.toggle('tilt', tilted);
        root
          .querySelectorAll('[data-camera]')
          .forEach((camera) => camera.setAttribute('aria-pressed', String(camera === b)));
      }),
  );
  const cells = Array.from(root.querySelectorAll<HTMLButtonElement>('.cell'));
  const inspect = root.querySelector<HTMLElement>('.inspect')!;
  function highlight(index: number | null) {
    root
      .querySelectorAll('.suggestion')
      .forEach((el) => el.classList.remove('suggestion', 'target', 'attack'));
    inspect.replaceChildren();
    if (index === null || busy || duel || finished) return;
    const rank = board[index];
    if (rank <= 0) return;
    const destinations = setup ? openingMoves(board, index) : s?.myTurn ? (s.moves[index] ?? []) : [];
    if (selected === null) {
      for (const to of destinations)
        cells[to].classList.add('suggestion', board[to] === -1 ? 'attack' : 'target');
    }
    const info =
      setup && selected !== null
        ? 'Escolha outra peça para trocar ou toque de novo para cancelar.'
        : rank >= 11
          ? 'Peça imóvel'
          : !setup && !s?.myTurn
            ? 'Aguarde sua vez'
            : destinations.length
              ? (setup ? 'Abertura possível' : 'Destinos') +
                ' · ' +
                destinations.map((to) => (board[to] === -1 ? 'Atacar ' : '') + coord(to)).join(', ')
              : setup
                ? 'Sem saída na abertura'
                : 'Sem movimentos';
    inspect.innerHTML =
      token(rank, uniform) +
      '<div><strong>' +
      coord(index) +
      ' · ' +
      nameOf(rank) +
      '</strong><div>' +
      info +
      '</div></div>';
  }
  // Keep the same buttons and pointer targets throughout a selection.
  function select(index: number | null) {
    selected = index;
    moves = index === null || setup ? [] : (s?.moves[index] ?? []);
    cells.forEach((cell, i) => {
      const destination = moves.includes(i);
      cell.setAttribute('aria-pressed', String(i === index));
      cell.classList.remove('suggestion');
      cell.classList.toggle('target', destination && board[i] === 0);
      cell.classList.toggle('attack', destination && board[i] === -1);
      if (!setup) cell.disabled = busy || !!duel || !s?.myTurn || (!s.moves[i] && !destination);
    });
    highlight(index);
  }
  highlight(selected);
  cells.forEach((b, i) => {
    if (board[i] > 0) {
      const show = () => {
        if (selected === null) highlight(i);
      };
      const clear = () => {
        if (selected === null) highlight(null);
      };
      b.onpointerenter = (e) => {
        if (e.pointerType === 'mouse') show();
      };
      b.onpointerleave = clear;
      b.onfocus = () => {
        if (b.matches(':focus-visible')) show();
      };
      b.onblur = clear;
    }
    b.onclick = () => {
      if (b.disabled || duel) return;
      if (selected === i) {
        select(null);
      } else if (selected !== null && setup) {
        const from = selected;
        [army[i - 60], army[from - 60]] = [army[from - 60], army[i - 60]];
        for (const pos of [from, i]) {
          board[pos] = army[pos - 60];
          const label = coord(pos) + ' · ' + nameOf(board[pos]);
          cells[pos].title = label;
          cells[pos].setAttribute('aria-label', label);
          cells[pos].innerHTML = token(board[pos], uniform);
        }
        select(null);
      } else if (selected !== null && moves.includes(i)) {
        void sync({ type: 'MOVE', from: selected, to: i });
      } else select(i);
    };
  });
}
render();
if (!preview)
  connect(
    () => match?.revision ?? -1,
    () => busy || !!duel,
    () => sync(),
  );
