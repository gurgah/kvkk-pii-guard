import { describe, it, expect } from 'vitest';
import {
  getSettings,
  updateSettings,
  incrementStat,
  isDomainDisabled,
  disableDomainPermanent,
  disableDomainTemp,
  enableDomain,
  clearTempDisabledDomains,
  addCustomDomain,
  removeCustomDomain,
  DEFAULT_SETTINGS,
} from '../src/shared/storage.js';

describe('storage', () => {
  describe('getSettings', () => {
    it('storage boşken varsayılan ayarları döndürür', async () => {
      const settings = await getSettings();
      expect(settings.enabled).toBe(true);
      expect(settings.allSites).toBe(false);
      expect(settings.disabledTypes).toEqual(['IP_ADRESI', 'PLAKA_TR']);
      expect(settings.disabledDomains).toEqual([]);
      expect(settings.tempDisabledDomains).toEqual([]);
      expect(settings.stats.totalScans).toBe(0);
    });

    it('kaydedilmiş ayarları döndürür', async () => {
      await updateSettings({ enabled: false });
      const settings = await getSettings();
      expect(settings.enabled).toBe(false);
    });
  });

  describe('updateSettings', () => {
    it('kısmi güncelleme yapar, diğer alanları korur', async () => {
      await updateSettings({ enabled: false });
      await updateSettings({ allSites: true });

      const settings = await getSettings();
      expect(settings.enabled).toBe(false);
      expect(settings.allSites).toBe(true);
      expect(settings.disabledTypes).toEqual(['IP_ADRESI', 'PLAKA_TR']);
    });

    it('disabledTypes güncellenebilir', async () => {
      await updateSettings({ disabledTypes: ['EMAIL', 'TC_KIMLIK'] });
      const settings = await getSettings();
      expect(settings.disabledTypes).toEqual(['EMAIL', 'TC_KIMLIK']);
    });
  });

  describe('incrementStat', () => {
    it('totalScans artırır', async () => {
      await incrementStat('totalScans');
      await incrementStat('totalScans');
      await incrementStat('totalScans');

      const settings = await getSettings();
      expect(settings.stats.totalScans).toBe(3);
    });

    it('belirli miktar artırır', async () => {
      await incrementStat('totalPiiFound', 5);
      const settings = await getSettings();
      expect(settings.stats.totalPiiFound).toBe(5);
    });
  });

  describe('isDomainDisabled', () => {
    it('devre dışı olmayan domain için false', () => {
      expect(isDomainDisabled(DEFAULT_SETTINGS, 'chatgpt.com')).toBe(false);
    });

    it('kalıcı devre dışı domain için true', () => {
      const settings = {
        ...DEFAULT_SETTINGS,
        disabledDomains: ['chatgpt.com'],
      };
      expect(isDomainDisabled(settings, 'chatgpt.com')).toBe(true);
    });

    it('geçici devre dışı domain için true', () => {
      const settings = {
        ...DEFAULT_SETTINGS,
        tempDisabledDomains: ['claude.ai'],
      };
      expect(isDomainDisabled(settings, 'claude.ai')).toBe(true);
    });

    it('farklı domain için false', () => {
      const settings = {
        ...DEFAULT_SETTINGS,
        disabledDomains: ['chatgpt.com'],
      };
      expect(isDomainDisabled(settings, 'claude.ai')).toBe(false);
    });
  });

  describe('disableDomainPermanent', () => {
    it('domaini kalıcı listeye ekler', async () => {
      await disableDomainPermanent('chatgpt.com');
      const settings = await getSettings();
      expect(settings.disabledDomains).toContain('chatgpt.com');
    });

    it('aynı domaini iki kez eklemez', async () => {
      await disableDomainPermanent('chatgpt.com');
      await disableDomainPermanent('chatgpt.com');
      const settings = await getSettings();
      expect(settings.disabledDomains.filter((d) => d === 'chatgpt.com')).toHaveLength(1);
    });
  });

  describe('disableDomainTemp', () => {
    it('domaini geçici listeye ekler', async () => {
      await disableDomainTemp('gemini.google.com');
      const settings = await getSettings();
      expect(settings.tempDisabledDomains).toContain('gemini.google.com');
    });
  });

  describe('enableDomain', () => {
    it('hem kalıcı hem geçici listeden kaldırır', async () => {
      await disableDomainPermanent('chatgpt.com');
      await disableDomainTemp('chatgpt.com');

      await enableDomain('chatgpt.com');

      const settings = await getSettings();
      expect(settings.disabledDomains).not.toContain('chatgpt.com');
      expect(settings.tempDisabledDomains).not.toContain('chatgpt.com');
    });

    it('diğer domainleri etkilemez', async () => {
      await disableDomainPermanent('chatgpt.com');
      await disableDomainPermanent('claude.ai');

      await enableDomain('chatgpt.com');

      const settings = await getSettings();
      expect(settings.disabledDomains).not.toContain('chatgpt.com');
      expect(settings.disabledDomains).toContain('claude.ai');
    });
  });

  describe('addCustomDomain', () => {
    it('özel domain ekler', async () => {
      await addCustomDomain('slack.com');
      const settings = await getSettings();
      expect(settings.customDomains).toContain('slack.com');
    });

    it('aynı domaini iki kez eklemez', async () => {
      await addCustomDomain('slack.com');
      await addCustomDomain('slack.com');
      const settings = await getSettings();
      expect(settings.customDomains.filter((d) => d === 'slack.com')).toHaveLength(1);
    });

    it('birden fazla domain ekler', async () => {
      await addCustomDomain('slack.com');
      await addCustomDomain('teams.microsoft.com');
      const settings = await getSettings();
      expect(settings.customDomains).toContain('slack.com');
      expect(settings.customDomains).toContain('teams.microsoft.com');
    });
  });

  describe('removeCustomDomain', () => {
    it('özel domaini kaldırır', async () => {
      await addCustomDomain('slack.com');
      await addCustomDomain('teams.microsoft.com');

      await removeCustomDomain('slack.com');

      const settings = await getSettings();
      expect(settings.customDomains).not.toContain('slack.com');
      expect(settings.customDomains).toContain('teams.microsoft.com');
    });

    it('olmayan domaini kaldırmaya çalışmak hata vermez', async () => {
      await addCustomDomain('test.com');
      await removeCustomDomain('nonexistent.com');
      const settings = await getSettings();
      expect(settings.customDomains).toContain('test.com');
    });
  });

  describe('clearTempDisabledDomains', () => {
    it('tüm geçici domainleri temizler, kalıcıları korur', async () => {
      await disableDomainPermanent('chatgpt.com');
      await disableDomainTemp('claude.ai');
      await disableDomainTemp('gemini.google.com');

      await clearTempDisabledDomains();

      const settings = await getSettings();
      expect(settings.tempDisabledDomains).toEqual([]);
      expect(settings.disabledDomains).toContain('chatgpt.com');
    });
  });
});
