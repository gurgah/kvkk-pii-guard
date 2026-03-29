import { vi } from 'vitest';

// chrome.storage.local mock
const storage = new Map<string, any>();

const chromeStorageLocal = {
  get: vi.fn(async (keys: string | string[]) => {
    if (typeof keys === 'string') {
      return { [keys]: storage.get(keys) };
    }
    const result: Record<string, any> = {};
    for (const k of keys) {
      result[k] = storage.get(k);
    }
    return result;
  }),
  set: vi.fn(async (items: Record<string, any>) => {
    for (const [k, v] of Object.entries(items)) {
      storage.set(k, v);
    }
  }),
  clear: vi.fn(async () => storage.clear()),
};

const chromeStorageOnChanged = {
  addListener: vi.fn(),
  removeListener: vi.fn(),
};

const chromeRuntimeSendMessage = vi.fn();
const chromeRuntimeOnMessage = { addListener: vi.fn() };
const chromeRuntimeOnInstalled = { addListener: vi.fn() };
const chromeRuntimeOnStartup = { addListener: vi.fn() };

const chromeAction = {
  setBadgeText: vi.fn(),
  setBadgeBackgroundColor: vi.fn(),
};

const chromePermissions = {
  request: vi.fn(async () => true),
  remove: vi.fn(async () => true),
};

// Global chrome mock
(globalThis as any).chrome = {
  storage: {
    local: chromeStorageLocal,
    onChanged: chromeStorageOnChanged,
  },
  runtime: {
    sendMessage: chromeRuntimeSendMessage,
    onMessage: chromeRuntimeOnMessage,
    onInstalled: chromeRuntimeOnInstalled,
    onStartup: chromeRuntimeOnStartup,
  },
  action: chromeAction,
  permissions: chromePermissions,
};

// Her test öncesi storage temizle
beforeEach(() => {
  storage.clear();
  vi.clearAllMocks();
});
