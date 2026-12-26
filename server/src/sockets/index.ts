import type { Server as HttpServer } from 'node:http';
import { logger } from '../config/logger';
import { handleAttendanceEvents } from '../modules/attendance/attendance.live';
import { closeOverdueSessions, findLiveSecret } from '../modules/attendance/attendance.service';
import { startSockets } from './io';

const OVERDUE_CHECK_MS = 60_000;

export function startRealtime(server: HttpServer) {
  const io = startSockets(server, (socket) => {
    if (socket.data.user.role === 'teacher') handleAttendanceEvents(socket, findLiveSecret);
  });

  const closeOverdue = () =>
    closeOverdueSessions().catch((error: unknown) => logger.error({ err: error }, 'Old classes could not be closed'));
  void closeOverdue();
  setInterval(() => void closeOverdue(), OVERDUE_CHECK_MS).unref();
  return io;
}
