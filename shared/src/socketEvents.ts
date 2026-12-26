import type { RosterEntry } from './attendance';
import type { GeneratorJobDto } from './generator';
import type { NoticeEvent } from './notices';

export const SOCKET_EVENTS = {
  /** Sent by the projector screen of a teacher, to receive the events of one class. */
  attendanceWatch: 'attendance:watch',
  attendanceUnwatch: 'attendance:unwatch',
  attendanceQr: 'attendance:qr',
  attendanceMarked: 'attendance:marked',
  attendanceClosed: 'attendance:closed',
  routineProgress: 'routine:progress',
  routineDone: 'routine:done',
  routineFailed: 'routine:failed',
  noticeNew: 'notice:new',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

export interface QrEvent {
  sessionId: string;
  /** The address inside the QR code. */
  url: string;
  /** Time until the next code. A duration works even when the clock of the screen is wrong. */
  expiresInMs: number;
}

export interface MarkedEvent {
  sessionId: string;
  entry: RosterEntry;
}

export interface ClosedEvent {
  sessionId: string;
}

/** The answer to `attendance:watch`. */
export type WatchReply = { ok: true; isOpen: boolean } | { ok: false; message: string };

export interface ServerToClientEvents {
  'attendance:qr': (event: QrEvent) => void;
  'attendance:marked': (event: MarkedEvent) => void;
  'attendance:closed': (event: ClosedEvent) => void;
  /** Sent only to the admin who started the generator. */
  'routine:progress': (job: GeneratorJobDto) => void;
  'routine:done': (job: GeneratorJobDto) => void;
  'routine:failed': (job: GeneratorJobDto) => void;
  /** Sent only to the readers of the notice. */
  'notice:new': (event: NoticeEvent) => void;
}

export interface ClientToServerEvents {
  'attendance:watch': (sessionId: string, reply: (answer: WatchReply) => void) => void;
  'attendance:unwatch': (sessionId: string) => void;
}
