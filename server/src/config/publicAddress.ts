import type { PublicAddress } from '@ums/shared';
import { env } from './env';

const LOCAL_HOST = /^(localhost|.*\.local|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/;

/** A printed QR code lives longer than a tunnel, so the address decides whether a warning is needed. */
export function describePublicAddress(): PublicAddress {
  const { origin, hostname } = new URL(env.PUBLIC_APP_URL);
  const kind = LOCAL_HOST.test(hostname)
    ? 'local'
    : hostname.endsWith('.trycloudflare.com')
      ? 'temporary'
      : 'permanent';
  return { origin, kind };
}
