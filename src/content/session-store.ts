declare const KvkkPii: any;

interface StoredSession {
  id: string;
  session: InstanceType<typeof KvkkPii.PiiSession>;
  originalText: string;
  maskedText: string;
  elementRef: WeakRef<HTMLElement>;
  timestamp: number;
}

const SESSION_TTL = 5 * 60 * 1000; // 5 dakika
const sessions = new Map<string, StoredSession>();

let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function ensureCleanupTimer(): void {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - SESSION_TTL;
    for (const [id, s] of sessions) {
      if (s.timestamp < cutoff || !s.elementRef.deref()) {
        sessions.delete(id);
      }
    }
    if (sessions.size === 0 && cleanupTimer) {
      clearInterval(cleanupTimer);
      cleanupTimer = null;
    }
  }, 30_000);
}

let idCounter = 0;

export function addSession(
  session: any,
  originalText: string,
  maskedText: string,
  element: HTMLElement,
): string {
  const id = `s_${++idCounter}`;
  sessions.set(id, {
    id,
    session,
    originalText,
    maskedText,
    elementRef: new WeakRef(element),
    timestamp: Date.now(),
  });
  ensureCleanupTimer();
  return id;
}

export function getSession(id: string): StoredSession | undefined {
  return sessions.get(id);
}

export function removeSession(id: string): void {
  sessions.delete(id);
}
