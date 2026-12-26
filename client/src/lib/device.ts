const KEY = 'ums-device';
let current: string | null = null;

function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** A random value that stays in this browser. It says nothing about the phone or its owner. */
export function getDeviceId(): string {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY);
    current = saved && /^[a-f\d]{32}$/.test(saved) ? saved : createId();
    localStorage.setItem(KEY, current);
  } catch {
    // The browser blocks storage. The value then lasts until the page closes.
    current ??= createId();
  }
  return current;
}
