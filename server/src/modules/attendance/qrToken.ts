import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { QR_WINDOW_SECONDS } from '@ums/shared';
import { env } from '../../config/env';

const WINDOW_MS = QR_WINDOW_SECONDS * 1000;
/** 128 bits of the HMAC. A shorter code has larger squares, so phones read it from the last row. */
const MAC_BYTES = 16;

export const createSessionSecret = () => randomBytes(32).toString('base64url');

export const windowAt = (time: number) => Math.floor(time / WINDOW_MS);
export const windowEnd = (window: number) => (window + 1) * WINDOW_MS;

function signWindow(sessionId: string, window: number, secret: string): Buffer {
  return createHmac('sha256', secret).update(`${sessionId}:${window}`).digest().subarray(0, MAC_BYTES);
}

/** The token names its session, so the server knows which secret to check it with. */
export function createQrToken(sessionId: string, secret: string, window = windowAt(Date.now())): string {
  const id = Buffer.from(sessionId, 'hex').toString('base64url');
  return `${id}.${signWindow(sessionId, window, secret).toString('base64url')}`;
}

/** The token sits behind the #, so it never reaches a server log. */
export const createQrLink = (token: string) => `${env.PUBLIC_APP_URL}/attend#t=${token}`;

export interface ParsedToken {
  sessionId: string;
  mac: Buffer;
}

export function parseQrToken(token: string): ParsedToken | null {
  const match = /^([\w-]{16})\.([\w-]{22})$/.exec(token);
  if (!match) return null;
  return {
    sessionId: Buffer.from(match[1]!, 'base64url').toString('hex'),
    mac: Buffer.from(match[2]!, 'base64url'),
  };
}

/** Accepts the current code and the one before it, so a slow phone still gets through. */
export function isCurrentToken({ sessionId, mac }: ParsedToken, secret: string, now = Date.now()): boolean {
  const current = windowAt(now);
  return [current, current - 1].some((window) => {
    const expected = signWindow(sessionId, window, secret);
    return expected.length === mac.length && timingSafeEqual(expected, mac);
  });
}

/** The session is part of the hash, so the stored value cannot follow a phone from class to class. */
export const hashDevice = (sessionId: string, deviceId: string) =>
  createHash('sha256').update(`${sessionId}:${deviceId}`).digest('hex');
