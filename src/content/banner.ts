import { RISK_COLORS, RISK_LABELS, ENTITY_TYPES } from '../shared/constants.js';
import {
  incrementStat,
  disableDomainPermanent,
  disableDomainTemp,
} from '../shared/storage.js';
import { insertText } from './input-adapters.js';
import { addSession, getSession, removeSession } from './session-store.js';

declare const KvkkPii: any;

const BANNER_STYLES = `
:host {
  all: initial;
  position: fixed;
  z-index: 2147483647;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.4;
}

.banner {
  background: #fffbeb;
  border: 2px solid #f59e0b;
  border-radius: 10px;
  padding: 14px 18px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.18);
  max-width: 520px;
  min-width: 320px;
  animation: slideDown 0.2s ease-out;
  color: #1f2937;
}

.banner.risk-CRITICAL { border-color: #dc2626; background: #fef2f2; }
.banner.risk-HIGH { border-color: #ea580c; background: #fff7ed; }
.banner.risk-MEDIUM { border-color: #d97706; background: #fffbeb; }
.banner.risk-LOW { border-color: #65a30d; background: #f0fdf4; }

@keyframes slideDown {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.title {
  font-weight: 700;
  font-size: 14px;
}

.risk-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
  color: #fff;
}

.entities {
  margin-bottom: 12px;
  font-size: 12px;
  color: #4b5563;
}

.entity-chip {
  display: inline-block;
  background: rgba(0,0,0,0.06);
  padding: 2px 8px;
  border-radius: 4px;
  margin: 2px 4px 2px 0;
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.btn {
  border: none;
  border-radius: 6px;
  padding: 7px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}

.btn:hover { opacity: 0.85; }

.btn-mask {
  background: #2563eb;
  color: #fff;
}

.btn-allow {
  background: #e5e7eb;
  color: #374151;
}

.btn-cancel {
  background: transparent;
  color: #6b7280;
  border: 1px solid #d1d5db;
}

.btn-undo {
  background: #7c3aed;
  color: #fff;
}

.site-actions {
  display: flex;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(0,0,0,0.08);
}

.btn-site {
  border: none;
  background: transparent;
  color: #9ca3af;
  font-size: 11px;
  cursor: pointer;
  padding: 2px 0;
  transition: color 0.15s;
}

.btn-site:hover { color: #6b7280; }

.separator {
  color: #d1d5db;
  font-size: 11px;
}

.masked-info {
  font-size: 12px;
  color: #4b5563;
  margin-bottom: 10px;
}
`;

interface PiiEntity {
  entityType: string;
  text: string;
  start: number;
  end: number;
  score: number;
}

interface PiiResult {
  entities: PiiEntity[];
}

let currentHost: HTMLDivElement | null = null;

function getEntityLabel(type: string): string {
  const found = ENTITY_TYPES.find((e) => e.type === type);
  return found ? found.label : type;
}

function getCurrentDomain(): string {
  return location.hostname;
}

export function showBanner(
  targetElement: HTMLElement,
  pastedText: string,
  result: PiiResult,
): void {
  removeBanner();

  const host = document.createElement('div');
  host.id = 'kvkk-pii-guard-banner';
  const shadow = host.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = BANNER_STYLES;
  shadow.appendChild(style);

  const report = new KvkkPii.PiiDetector().complianceReport(pastedText);
  const riskLevel: string = report.riskLevel;

  const grouped = new Map<string, number>();
  for (const entity of result.entities) {
    grouped.set(entity.entityType, (grouped.get(entity.entityType) || 0) + 1);
  }

  const banner = document.createElement('div');
  banner.className = `banner risk-${riskLevel}`;

  // Başlık satırı
  const titleRow = document.createElement('div');
  titleRow.className = 'title-row';

  const title = document.createElement('span');
  title.className = 'title';
  title.textContent = 'Kişisel Veri Tespit Edildi';

  const riskBadge = document.createElement('span');
  riskBadge.className = 'risk-badge';
  riskBadge.style.background = RISK_COLORS[riskLevel] || '#6b7280';
  riskBadge.textContent = RISK_LABELS[riskLevel] || riskLevel;

  titleRow.appendChild(title);
  titleRow.appendChild(riskBadge);
  banner.appendChild(titleRow);

  // Entity chip'leri
  const entities = document.createElement('div');
  entities.className = 'entities';
  for (const [type, count] of grouped) {
    const chip = document.createElement('span');
    chip.className = 'entity-chip';
    chip.textContent = `${getEntityLabel(type)} (${count})`;
    entities.appendChild(chip);
  }
  banner.appendChild(entities);

  // Ana butonlar
  const actions = document.createElement('div');
  actions.className = 'actions';

  const btnMask = document.createElement('button');
  btnMask.className = 'btn btn-mask';
  btnMask.textContent = 'Maskele ve Yapıştır';
  btnMask.addEventListener('click', () => {
    const detector = new KvkkPii.PiiDetector();
    const session = detector.createSession(pastedText);
    const maskedText = session.mask();
    insertText(targetElement, maskedText);
    incrementStat('totalMasked');

    chrome.runtime.sendMessage({
      type: 'PII_DETECTED',
      count: result.entities.length,
      risk: riskLevel,
    });

    const sessionId = addSession(
      session,
      pastedText,
      maskedText,
      targetElement,
    );
    showMaskedBanner(shadow, banner, sessionId, grouped, targetElement);
  });

  const btnAllow = document.createElement('button');
  btnAllow.className = 'btn btn-allow';
  btnAllow.textContent = 'Yine de Yapıştır';
  btnAllow.addEventListener('click', () => {
    insertText(targetElement, pastedText);
    chrome.runtime.sendMessage({
      type: 'PII_DETECTED',
      count: result.entities.length,
      risk: riskLevel,
    });
    removeBanner();
  });

  const btnCancel = document.createElement('button');
  btnCancel.className = 'btn btn-cancel';
  btnCancel.textContent = 'İptal';
  btnCancel.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'PII_CLEARED' });
    removeBanner();
  });

  actions.appendChild(btnMask);
  actions.appendChild(btnAllow);
  actions.appendChild(btnCancel);
  banner.appendChild(actions);

  // Site kaldırma butonları (adblock tarzı)
  const domain = getCurrentDomain();
  const siteActions = document.createElement('div');
  siteActions.className = 'site-actions';

  const btnTempDisable = document.createElement('button');
  btnTempDisable.className = 'btn-site';
  btnTempDisable.textContent = `Bu site için geçici kaldır`;
  btnTempDisable.addEventListener('click', () => {
    disableDomainTemp(domain);
    insertText(targetElement, pastedText);
    removeBanner();
  });

  const sep = document.createElement('span');
  sep.className = 'separator';
  sep.textContent = '|';

  const btnPermDisable = document.createElement('button');
  btnPermDisable.className = 'btn-site';
  btnPermDisable.textContent = `Bu site için kalıcı kaldır`;
  btnPermDisable.addEventListener('click', () => {
    disableDomainPermanent(domain);
    insertText(targetElement, pastedText);
    removeBanner();
  });

  siteActions.appendChild(btnTempDisable);
  siteActions.appendChild(sep);
  siteActions.appendChild(btnPermDisable);
  banner.appendChild(siteActions);

  shadow.appendChild(banner);

  positionBanner(host, targetElement);
  document.body.appendChild(host);
  currentHost = host;

  incrementStat('totalScans');
  incrementStat('totalPiiFound', result.entities.length);
}

function showMaskedBanner(
  shadow: ShadowRoot,
  banner: HTMLDivElement,
  sessionId: string,
  grouped: Map<string, number>,
  targetElement: HTMLElement,
): void {
  banner.innerHTML = '';
  banner.className = 'banner risk-LOW';

  const info = document.createElement('div');
  info.className = 'masked-info';
  const parts: string[] = [];
  for (const [type, count] of grouped) {
    parts.push(`${getEntityLabel(type)} (${count})`);
  }
  info.textContent = `Maskelendi: ${parts.join(' · ')}`;
  banner.appendChild(info);

  const actions = document.createElement('div');
  actions.className = 'actions';

  const btnUndo = document.createElement('button');
  btnUndo.className = 'btn btn-undo';
  btnUndo.textContent = 'Geri Al';
  btnUndo.addEventListener('click', () => {
    const stored = getSession(sessionId);
    if (stored) {
      insertText(targetElement, stored.originalText);
      removeSession(sessionId);
    }
    chrome.runtime.sendMessage({ type: 'PII_CLEARED' });
    removeBanner();
  });

  const btnClose = document.createElement('button');
  btnClose.className = 'btn btn-cancel';
  btnClose.textContent = 'Kapat';
  btnClose.addEventListener('click', () => removeBanner());

  actions.appendChild(btnUndo);
  actions.appendChild(btnClose);
  banner.appendChild(actions);

  setTimeout(() => removeBanner(), 30_000);
}

function positionBanner(host: HTMLDivElement, target: HTMLElement): void {
  const rect = target.getBoundingClientRect();
  const bannerHeight = 180;

  let top = rect.top - bannerHeight - 8;
  if (top < 8) {
    top = rect.bottom + 8;
  }

  let left = rect.left;
  if (left + 520 > window.innerWidth) {
    left = window.innerWidth - 530;
  }
  if (left < 8) left = 8;

  host.style.position = 'fixed';
  host.style.top = `${top}px`;
  host.style.left = `${left}px`;
  host.style.zIndex = '2147483647';
}

export function removeBanner(): void {
  if (currentHost) {
    currentHost.remove();
    currentHost = null;
  }
}
