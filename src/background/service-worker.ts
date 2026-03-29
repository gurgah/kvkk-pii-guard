import { DEFAULT_SETTINGS, clearTempDisabledDomains, getSettings } from '../shared/storage.js';
import { AI_DOMAINS } from '../shared/constants.js';

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
});

chrome.runtime.onStartup.addListener(() => {
  clearTempDisabledDomains();
});

// "Tüm siteler" modu açıldığında, yeni açılan sayfalara content script inject et
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) return;

  const settings = await getSettings();
  if (!settings.enabled) return;

  const url = new URL(tab.url);
  if (!tab.url.startsWith('https://')) return;

  // Zaten AI domainlerinde content_scripts otomatik çalışıyor
  const isAiDomain = AI_DOMAINS.some((d) => url.hostname === d || url.hostname.endsWith('.' + d));

  // Custom domain mi?
  const isCustomDomain = settings.customDomains.includes(url.hostname);

  // allSites modunda → her siteye inject (AI domain'ler hariç, onlar zaten otomatik)
  // Normal modda → sadece custom domain'lere inject
  if (isAiDomain) return;
  if (!settings.allSites && !isCustomDomain) return;

  try {
    // Zaten inject edilmiş mi kontrol et
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => !!(window as any).__kvkkPiiGuardLoaded,
    });
    if (result?.result) return;

    // Content script'leri inject et
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['vendor/kvkk-pii.iife.js', 'dist/content/main.js'],
    });
  } catch {
    // İzin yoksa veya özel sayfa (chrome://) ise sessizce atla
  }
});

chrome.runtime.onMessage.addListener(
  (msg: any, sender: chrome.runtime.MessageSender): undefined => {
    if (!sender.tab?.id) return;
    const tabId = sender.tab.id;

    if (msg.type === 'PII_DETECTED') {
      chrome.action.setBadgeText({ text: String(msg.count), tabId });
      chrome.action.setBadgeBackgroundColor({
        color: msg.risk === 'CRITICAL' ? '#DC2626' : '#F59E0B',
        tabId,
      });
    }

    if (msg.type === 'PII_CLEARED') {
      chrome.action.setBadgeText({ text: '', tabId });
    }
  },
);
