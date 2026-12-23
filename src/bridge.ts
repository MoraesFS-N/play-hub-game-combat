import { readBridgeMessage, sendBridgeMessage } from '@play-hub/game-sdk';
import { followMatch, type SocketGrant } from './live';
import type { Match } from './rules';
export let practice = false;
const requestId = crypto.randomUUID();
let path = '',
  ticket = '',
  csrf: Promise<Record<string, string>> | undefined;
function send(type: 'GAME_READY' | 'GAME_INITIALIZED' | 'GAME_EXIT_REQUESTED') {
  sendBridgeMessage(parent, location.origin, { protocolVersion: 1, requestId, type, payload: {} });
}
export function leave() {
  send('GAME_EXIT_REQUESTED');
}
class Conflict extends Error {}
async function request<T>(suffix = '', body?: object): Promise<T> {
  const headers: Record<string, string> = { 'X-Game-Ticket': ticket };
  if (body) {
    csrf ??= fetch('/api/auth/csrf')
      .then((r) => r.json())
      .then((v) => ({ [v.headerName]: v.token }))
      .catch((e) => {
        csrf = undefined;
        throw e;
      });
    Object.assign(headers, await csrf, { 'Content-Type': 'application/json' });
  }
  const r = await fetch(path + suffix, {
    method: body ? 'POST' : 'GET',
    headers,
    cache: 'no-store',
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    if (r.status === 403) csrf = undefined;
    if (r.status === 409) throw new Conflict('O campo mudou. Confira a posição e tente novamente.');
    throw Error(
      r.status === 400
        ? 'Jogada inválida. Escolha uma das casas destacadas.'
        : 'Acesso interrompido. Volte à sala e entre novamente.',
    );
  }
  return r.json();
}
export const read = () => request<Match>();
export async function command(expectedRevision: number, body: object) {
  const commandId = crypto.randomUUID();
  const submit = (revision: number) =>
    request<Match>('/commands', { ...body, expectedRevision: revision, commandId });
  try {
    return await submit(expectedRevision);
  } catch (e) {
    // Only the other seat's deployment can change revision 0 without affecting our draft.
    if (!(e instanceof Conflict) || expectedRevision !== 0 || !('type' in body) || body.type !== 'PLACE_ARMY')
      throw e;
    const current = await read();
    if (current.state.ready) return current;
    if (current.revision !== 1 || current.state.phase !== 'SETUP') throw e;
    return submit(current.revision);
  }
}
export function connect(revision: () => number, blocked: () => boolean, refresh: () => Promise<void>) {
  window.addEventListener('message', (e) => {
    const message = readBridgeMessage(e, location.origin, parent);
    if (path || message?.type !== 'PLATFORM_INIT' || message.requestId !== requestId) return;
    practice = message.payload.playerId === 'practice';
    path =
      (practice ? '/api/combat/practice/' : '/api/combat/game/') +
      encodeURIComponent(message.payload.matchId);
    ticket = message.payload.ticket;
    if (practice) {
      void refresh().then(() => {
        if (revision() >= 0) send('GAME_INITIALIZED');
      });
      return;
    }
    const stop = followMatch(
      () => request<SocketGrant>('/socket-ticket', {}),
      revision,
      blocked,
      async () => {
        const first = revision() < 0;
        await refresh();
        if (first && revision() >= 0) send('GAME_INITIALIZED');
      },
      () => {},
    );
    window.addEventListener('pagehide', stop, { once: true });
  });
  send('GAME_READY');
}
