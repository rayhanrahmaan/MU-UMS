import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@ums/shared';
import { getAccessToken, refreshSession } from './api';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const RETRY_MS = 1500;

let socket: AppSocket | null = null;
let users = 0;
let retryTimer: number | undefined;

/** The library retries network problems itself. A refusal by the server ends its retries, so this one follows. */
function connectLater(current: AppSocket, needsNewToken: boolean) {
  window.clearTimeout(retryTimer);
  retryTimer = window.setTimeout(async () => {
    if (needsNewToken) {
      try {
        // Without a session the next API call moves the user to the login page.
        if (!(await refreshSession())) return;
      } catch {
        if (current === socket) connectLater(current, true);
        return;
      }
    }
    if (current === socket) current.connect();
  }, RETRY_MS);
}

function createSocket(): AppSocket {
  const current: AppSocket = io({
    autoConnect: false,
    // Called for each connection, so a reconnect always sends the newest token.
    auth: (send) => send({ token: getAccessToken() }),
    reconnectionDelayMax: 4000,
  });
  current.on('connect_error', (error) => {
    if (current.active) return;
    if (error.message === 'TOKEN_INVALID') connectLater(current, true);
    else if (error.message === 'UNAVAILABLE') connectLater(current, false);
  });
  current.on('disconnect', (reason) => {
    if (reason === 'io server disconnect') connectLater(current, true);
  });
  return current;
}

/** One connection for the whole app. Call `releaseSocket` when the screen no longer needs it. */
export function acquireSocket(): AppSocket {
  users += 1;
  socket ??= createSocket();
  if (!socket.active) socket.connect();
  return socket;
}

export function releaseSocket() {
  users -= 1;
  if (users > 0) return;
  window.clearTimeout(retryTimer);
  socket?.disconnect();
  socket = null;
}
