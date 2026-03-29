import { describe, it, expect, vi } from 'vitest';
import { addSession, getSession, removeSession } from '../src/content/session-store.js';

describe('session-store', () => {
  function mockElement(): HTMLElement {
    const el = document.createElement('div');
    document.body.appendChild(el);
    return el;
  }

  const mockSession = { mask: vi.fn(), restore: vi.fn() };

  it('session ekler ve geri alır', () => {
    const el = mockElement();
    const id = addSession(mockSession, 'orijinal', 'maskeli', el);

    expect(id).toBeTruthy();
    expect(id.startsWith('s_')).toBe(true);

    const stored = getSession(id);
    expect(stored).toBeDefined();
    expect(stored!.originalText).toBe('orijinal');
    expect(stored!.maskedText).toBe('maskeli');
    expect(stored!.session).toBe(mockSession);
  });

  it('session siler', () => {
    const el = mockElement();
    const id = addSession(mockSession, 'test', 'masked', el);

    removeSession(id);

    expect(getSession(id)).toBeUndefined();
  });

  it('olmayan session için undefined döner', () => {
    expect(getSession('nonexistent')).toBeUndefined();
  });

  it('birden fazla session yönetir', () => {
    const el1 = mockElement();
    const el2 = mockElement();

    const id1 = addSession(mockSession, 'text1', 'masked1', el1);
    const id2 = addSession(mockSession, 'text2', 'masked2', el2);

    expect(id1).not.toBe(id2);
    expect(getSession(id1)!.originalText).toBe('text1');
    expect(getSession(id2)!.originalText).toBe('text2');

    removeSession(id1);
    expect(getSession(id1)).toBeUndefined();
    expect(getSession(id2)).toBeDefined();
  });

  it('element referansını WeakRef ile tutar', () => {
    const el = mockElement();
    const id = addSession(mockSession, 'test', 'masked', el);

    const stored = getSession(id);
    expect(stored!.elementRef.deref()).toBe(el);
  });

  it('timestamp kaydeder', () => {
    const el = mockElement();
    const before = Date.now();
    const id = addSession(mockSession, 'test', 'masked', el);
    const after = Date.now();

    const stored = getSession(id);
    expect(stored!.timestamp).toBeGreaterThanOrEqual(before);
    expect(stored!.timestamp).toBeLessThanOrEqual(after);
  });
});
