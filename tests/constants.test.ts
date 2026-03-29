import { describe, it, expect } from 'vitest';
import {
  AI_DOMAINS,
  ENTITY_TYPES,
  RISK_COLORS,
  RISK_LABELS,
  DEFAULT_DISABLED_TYPES,
} from '../src/shared/constants.js';

describe('constants', () => {
  describe('AI_DOMAINS', () => {
    it('en az 15 AI domaini içerir', () => {
      expect(AI_DOMAINS.length).toBeGreaterThanOrEqual(15);
    });

    it('büyük AI servislerini içerir', () => {
      const domains = AI_DOMAINS as readonly string[];
      expect(domains).toContain('chatgpt.com');
      expect(domains).toContain('chat.openai.com');
      expect(domains).toContain('claude.ai');
      expect(domains).toContain('gemini.google.com');
      expect(domains).toContain('chat.deepseek.com');
      expect(domains).toContain('grok.com');
      expect(domains).toContain('copilot.microsoft.com');
      expect(domains).toContain('www.perplexity.ai');
    });

    it('Çin AI servislerini içerir', () => {
      const domains = AI_DOMAINS as readonly string[];
      expect(domains).toContain('chat.qwenlm.ai');
      expect(domains).toContain('tongyi.aliyun.com');
    });

    it('tüm domainler benzersiz', () => {
      const unique = new Set(AI_DOMAINS);
      expect(unique.size).toBe(AI_DOMAINS.length);
    });
  });

  describe('ENTITY_TYPES', () => {
    it('9 entity tipi içerir', () => {
      expect(ENTITY_TYPES).toHaveLength(9);
    });

    it('her entity\'nin type, label ve risk alanı var', () => {
      for (const entity of ENTITY_TYPES) {
        expect(entity.type).toBeTruthy();
        expect(entity.label).toBeTruthy();
        expect(entity.risk).toBeTruthy();
      }
    });

    it('TC_KIMLIK ve KREDI_KARTI kritik risk', () => {
      const tc = ENTITY_TYPES.find((e) => e.type === 'TC_KIMLIK');
      const kk = ENTITY_TYPES.find((e) => e.type === 'KREDI_KARTI');
      expect(tc?.risk).toBe('CRITICAL');
      expect(kk?.risk).toBe('CRITICAL');
    });

    it('IP_ADRESI ve PLAKA_TR düşük risk', () => {
      const ip = ENTITY_TYPES.find((e) => e.type === 'IP_ADRESI');
      const plaka = ENTITY_TYPES.find((e) => e.type === 'PLAKA_TR');
      expect(ip?.risk).toBe('LOW');
      expect(plaka?.risk).toBe('LOW');
    });

    it('label\'larda Türkçe karakter kullanılmış', () => {
      const kk = ENTITY_TYPES.find((e) => e.type === 'KREDI_KARTI');
      expect(kk?.label).toBe('Kredi Kartı');
    });
  });

  describe('RISK_COLORS', () => {
    it('4 risk seviyesi için renk tanımlı', () => {
      expect(RISK_COLORS.CRITICAL).toBeDefined();
      expect(RISK_COLORS.HIGH).toBeDefined();
      expect(RISK_COLORS.MEDIUM).toBeDefined();
      expect(RISK_COLORS.LOW).toBeDefined();
    });

    it('renkler hex formatında', () => {
      for (const color of Object.values(RISK_COLORS)) {
        expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    });
  });

  describe('RISK_LABELS', () => {
    it('Türkçe etiketler doğru', () => {
      expect(RISK_LABELS.CRITICAL).toBe('Kritik');
      expect(RISK_LABELS.HIGH).toBe('Yüksek');
      expect(RISK_LABELS.MEDIUM).toBe('Orta');
      expect(RISK_LABELS.LOW).toBe('Düşük');
    });
  });

  describe('DEFAULT_DISABLED_TYPES', () => {
    it('sadece düşük riskli entity\'leri içerir', () => {
      expect(DEFAULT_DISABLED_TYPES).toEqual(['IP_ADRESI', 'PLAKA_TR']);
    });
  });
});
