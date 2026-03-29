import { DEFAULT_DISABLED_TYPES } from './constants.js';
import type { GuardSettings } from './types.js';

export const DEFAULT_SETTINGS: GuardSettings = {
  enabled: true,
  allSites: false,
  disabledTypes: [...DEFAULT_DISABLED_TYPES],
  customDomains: [],
  disabledDomains: [],
  tempDisabledDomains: [],
  stats: { totalScans: 0, totalPiiFound: 0, totalMasked: 0 },
};

export async function getSettings(): Promise<GuardSettings> {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULT_SETTINGS, ...settings };
}

export async function updateSettings(
  partial: Partial<GuardSettings>,
): Promise<void> {
  const current = await getSettings();
  await chrome.storage.local.set({ settings: { ...current, ...partial } });
}

export async function incrementStat(
  key: keyof GuardSettings['stats'],
  amount = 1,
): Promise<void> {
  const current = await getSettings();
  current.stats[key] += amount;
  await chrome.storage.local.set({ settings: current });
}

/** Domain bu site için devre dışı mı? (geçici veya kalıcı) */
export function isDomainDisabled(
  settings: GuardSettings,
  hostname: string,
): boolean {
  return (
    settings.disabledDomains.includes(hostname) ||
    settings.tempDisabledDomains.includes(hostname)
  );
}

/** Kalıcı olarak devre dışı bırak */
export async function disableDomainPermanent(domain: string): Promise<void> {
  const current = await getSettings();
  if (!current.disabledDomains.includes(domain)) {
    current.disabledDomains.push(domain);
    await chrome.storage.local.set({ settings: current });
  }
}

/** Geçici olarak devre dışı bırak (oturum süresince) */
export async function disableDomainTemp(domain: string): Promise<void> {
  const current = await getSettings();
  if (!current.tempDisabledDomains.includes(domain)) {
    current.tempDisabledDomains.push(domain);
    await chrome.storage.local.set({ settings: current });
  }
}

/** Kalıcı devre dışı listesinden kaldır */
export async function enableDomain(domain: string): Promise<void> {
  const current = await getSettings();
  current.disabledDomains = current.disabledDomains.filter((d) => d !== domain);
  current.tempDisabledDomains = current.tempDisabledDomains.filter(
    (d) => d !== domain,
  );
  await chrome.storage.local.set({ settings: current });
}

/** Kullanıcının eklediği özel domain ekle */
export async function addCustomDomain(domain: string): Promise<void> {
  const current = await getSettings();
  if (!current.customDomains.includes(domain)) {
    current.customDomains.push(domain);
    await chrome.storage.local.set({ settings: current });
  }
}

/** Kullanıcının eklediği özel domain kaldır */
export async function removeCustomDomain(domain: string): Promise<void> {
  const current = await getSettings();
  current.customDomains = current.customDomains.filter((d) => d !== domain);
  await chrome.storage.local.set({ settings: current });
}

/** Tüm geçici devre dışı domainleri temizle */
export async function clearTempDisabledDomains(): Promise<void> {
  const current = await getSettings();
  current.tempDisabledDomains = [];
  await chrome.storage.local.set({ settings: current });
}
