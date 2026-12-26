import type { Server as HttpServer } from 'node:http';
import { Server, type DefaultEventsMap, type Socket } from 'socket.io';
import type { ClientToServerEvents, Role, ServerToClientEvents } from '@ums/shared';
import type { CurrentUser } from '../middleware/auth';
import { verifyAccessToken } from '../modules/auth/token.service';
import { UserModel } from '../modules/users/user.model';
import { AppError } from '../utils/errors';

interface SocketData {
  user: CurrentUser;
}
export type AppServer = Server<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;
export type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;

let io: AppServer | null = null;

export const userRoom = (id: string) => `user:${id}`;
export const roleRoom = (role: Role) => `role:${role}`;

/** The same checks as for a REST request: a valid access token and an active account. */
async function authenticate(socket: AppSocket) {
  const token: unknown = socket.handshake.auth.token;
  if (typeof token !== 'string') throw new Error('TOKEN_INVALID');
  const user = await UserModel.findById(verifyAccessToken(token)).lean();
  if (!user?.isActive) throw new Error('SESSION_ENDED');
  if (user.mustChangePassword) throw new Error('PASSWORD_CHANGE_REQUIRED');
  socket.data.user = { id: user._id, role: user.role };
}

export function startSockets(server: HttpServer, onConnection: (socket: AppSocket) => void): AppServer {
  io = new Server(server, { serveClient: false, maxHttpBufferSize: 10_000 });
  io.use((socket, next) => {
    // The message is the error code. The client renews its token when it gets TOKEN_INVALID.
    authenticate(socket).then(
      () => next(),
      (error: unknown) => {
        const code = error instanceof AppError ? error.code : error instanceof Error ? error.message : '';
        const isKnown = ['TOKEN_INVALID', 'SESSION_ENDED', 'PASSWORD_CHANGE_REQUIRED'].includes(code);
        next(new Error(isKnown ? code : 'UNAVAILABLE'));
      },
    );
  });
  io.on('connection', (socket) => {
    const { id, role } = socket.data.user;
    void socket.join([userRoom(id.toString()), roleRoom(role)]);
    onConnection(socket);
  });
  return io;
}

/** Null before the server starts, and in scripts such as the seed. */
export const getIo = () => io;

/** Ends the live connections of an account that lost its access. */
export function disconnectUser(id: string) {
  io?.in(userRoom(id)).disconnectSockets(true);
}
