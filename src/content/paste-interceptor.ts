import { getSettings, isDomainDisabled } from '../shared/storage.js';
import { showBanner, removeBanner } from './banner.js';
import type { GuardSettings } from '../shared/types.js';

declare const KvkkPii: any;

let cachedSettings: GuardSettings | null = null;

async function loadSettings(): Promise<GuardSettings> {
  cachedSettings = await getSettings();
  return cachedSettings;
}

function handlePaste(e: ClipboardEvent): void {
  const text = e.clipboardData?.getData('text/plain');
  if (!text || text.length < 5) return;

  const settings = cachedSettings;
  if (!settings?.enabled) return;

  // Bu site için devre dışı bırakılmış mı? (geçici veya kalıcı)
  if (isDomainDisabled(settings, location.hostname)) return;

  const detector = new KvkkPii.PiiDetector({ disable: settings.disabledTypes });
  const result = detector.analyze(text);

  if (result.entities.length === 0) return;

  // PII tespit edildi — paste'i engelle
  e.preventDefault();
  e.stopImmediatePropagation();

  const target = findInputElement(e.target as HTMLElement);
  if (!target) return;

  showBanner(target, text, result);
}

/**
 * Paste event'in hedefinden en yakin input elementini bul.
 * ProseMirror'da event target ic bir <p> veya <span> olabilir.
 */
function findInputElement(el: HTMLElement): HTMLElement | null {
  // contentEditable ata elemana cik
  let current: HTMLElement | null = el;
  while (current) {
    if (
      current instanceof HTMLTextAreaElement ||
      current instanceof HTMLInputElement ||
      current.isContentEditable
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return el;
}

export function initPasteInterceptor(): void {
  // Ayarlari yukle
  loadSettings();

  // Ayar degisikliklerini dinle
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.settings) {
      cachedSettings = changes.settings.newValue;
    }
  });

  // Paste event — capture phase, en yuksek oncelik
  document.addEventListener('paste', handlePaste, { capture: true });

  console.log('[kvkk-pii Guard] aktif');
}
