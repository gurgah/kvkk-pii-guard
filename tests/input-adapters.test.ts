import { describe, it, expect, vi, beforeAll } from 'vitest';
import { insertText, getText } from '../src/content/input-adapters.js';

// jsdom'da execCommand yok — mock'la
beforeAll(() => {
  document.execCommand = vi.fn(() => false);
});

describe('input-adapters', () => {
  describe('insertText — textarea', () => {
    it('textarea\'ya metin yazar', () => {
      const textarea = document.createElement('textarea');
      document.body.appendChild(textarea);

      insertText(textarea, 'test metni');

      expect(textarea.value).toBe('test metni');
    });

    it('mevcut içeriği temizleyip yeni metin yazar', () => {
      const textarea = document.createElement('textarea');
      textarea.value = 'eski metin';
      document.body.appendChild(textarea);

      insertText(textarea, 'yeni metin');

      expect(textarea.value).toBe('yeni metin');
    });

    it('input event tetikler', () => {
      const textarea = document.createElement('textarea');
      document.body.appendChild(textarea);
      const handler = vi.fn();
      textarea.addEventListener('input', handler);

      insertText(textarea, 'test');

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('insertText — input', () => {
    it('text input\'a metin yazar', () => {
      const input = document.createElement('input');
      input.type = 'text';
      document.body.appendChild(input);

      insertText(input, 'test value');

      expect(input.value).toBe('test value');
    });
  });

  describe('insertText — contentEditable', () => {
    it('contentEditable div\'e metin yazar', () => {
      const div = document.createElement('div');
      div.contentEditable = 'true';
      document.body.appendChild(div);

      insertText(div, 'editable text');

      // jsdom'da execCommand çalışmayabilir, fallback devreye girer
      expect(div.textContent).toBe('editable text');
    });
  });

  describe('getText', () => {
    it('textarea\'dan metin okur', () => {
      const textarea = document.createElement('textarea');
      textarea.value = 'textarea value';

      expect(getText(textarea)).toBe('textarea value');
    });

    it('input\'tan metin okur', () => {
      const input = document.createElement('input');
      input.value = 'input value';

      expect(getText(input)).toBe('input value');
    });

    it('contentEditable div\'den metin okur', () => {
      const div = document.createElement('div');
      div.textContent = 'div content';

      expect(getText(div)).toBe('div content');
    });

    it('boş element için boş string döner', () => {
      const div = document.createElement('div');
      expect(getText(div)).toBe('');
    });
  });
});
