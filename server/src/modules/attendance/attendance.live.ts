import type { RosterEntry } from '@ums/shared';
import { logger } from '../../config/logger';
import { getIo, type AppSocket } from '../../sockets/io';
import { AppError } from '../../utils/errors';
import { idParams } from '../../utils/validation';
import { createQrLink, createQrToken, windowAt, windowEnd } from './qrToken';

/** Only the teacher of the class can join this room. */
const roomOf = (sessionId: string) => `attendance:${sessionId}`;

/** Secrets of the open classes that a screen shows now. They stay on the server. */
const watched = new Map<string, string>();
let timer: NodeJS.Timeout | null = null;

function createQrEvent(sessionId: string, secret: string) {
  const now = Date.now();
  const window = windowAt(now);
  return {
    sessionId,
    url: createQrLink(createQrToken(sessionId, secret, window)),
    expiresInMs: windowEnd(window) - now,
  };
}

/** Sends a new code to every screen at the start of each window. Stops when no screen is left. */
function scheduleCodes() {
  if (timer || watched.size === 0) return;
  timer = setTimeout(
    () => {
      timer = null;
      const io = getIo();
      for (const [sessionId, secret] of watched) {
        if (!io?.sockets.adapter.rooms.has(roomOf(sessionId))) watched.delete(sessionId);
        else io.to(roomOf(sessionId)).emit('attendance:qr', createQrEvent(sessionId, secret));
      }
      scheduleCodes();
    },
    // A little after the change, so the timer never fires inside the old window.
    windowEnd(windowAt(Date.now())) - Date.now() + 5,
  );
}

export function announceMarked(sessionId: string, entry: RosterEntry) {
  getIo()?.to(roomOf(sessionId)).emit('attendance:marked', { sessionId, entry });
}

export function announceClosed(sessionId: string) {
  watched.delete(sessionId);
  getIo()?.to(roomOf(sessionId)).emit('attendance:closed', { sessionId });
}

type FindSecret = (user: AppSocket['data']['user'], sessionId: string) => Promise<string | null>;

/** `findSecret` checks the owner and returns null for a closed class. */
export function handleAttendanceEvents(socket: AppSocket, findSecret: FindSecret) {
  socket.on('attendance:watch', async (sessionId, reply) => {
    if (typeof reply !== 'function') return;
    try {
      const { id } = idParams.parse({ id: sessionId });
      const secret = await findSecret(socket.data.user, id);
      await socket.join(roomOf(id));
      reply({ ok: true, isOpen: secret !== null });
      if (secret === null) return;
      watched.set(id, secret);
      socket.emit('attendance:qr', createQrEvent(id, secret));
      scheduleCodes();
    } catch (error) {
      if (!(error instanceof AppError)) logger.warn({ err: error }, 'A screen could not join its class');
      reply({ ok: false, message: error instanceof AppError ? error.message : 'The live connection failed' });
    }
  });
  socket.on('attendance:unwatch', (sessionId) => {
    if (typeof sessionId === 'string') void socket.leave(roomOf(sessionId));
  });
}
