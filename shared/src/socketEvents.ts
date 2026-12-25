export const SOCKET_EVENTS = {
  attendanceQr: 'attendance:qr',
  attendanceMarked: 'attendance:marked',
  attendanceClosed: 'attendance:closed',
  routineProgress: 'routine:progress',
  routineDone: 'routine:done',
  routineFailed: 'routine:failed',
  noticeNew: 'notice:new',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
