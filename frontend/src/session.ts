import type { Session } from './types.js';
/**
 * Keeps authentication tokens in memory and rejects operations from invalidated sessions.
 * @param now - Clock returning milliseconds since the Unix epoch.
 * @returns Session generation, validation, installation and clearing operations.
 * @remarks The backend independently validates the bearer token on protected routes.
 */
export function createSessionGate(now = Date.now) {
  let generation = 0,
    active: Session | null = null;
  return {
    epoch: () => generation,
    current: () => active,
    valid(epoch: number, token?: string) {
      return (
        epoch === generation &&
        (token === undefined || (active?.token === token && active.expiry * 1000 > now()))
      );
    },
    install(epoch: number, session: Session) {
      if (
        epoch !== generation ||
        active !== null ||
        !session ||
        typeof session.token !== 'string' ||
        !session.token ||
        !Number.isSafeInteger(session.expiry) ||
        session.expiry * 1000 <= now() ||
        !['sender', 'receiver'].includes(session.role) ||
        typeof session.wallet !== 'string'
      )
        return false;
      active = { ...session };
      return true;
    },
    clear() {
      generation++;
      const previous = active;
      active = null;
      return previous;
    },
  };
}
