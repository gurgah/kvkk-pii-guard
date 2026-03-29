export const AI_DOMAINS = [
  // OpenAI
  'chat.openai.com',
  'chatgpt.com',
  // Anthropic
  'claude.ai',
  // Google
  'gemini.google.com',
  'aistudio.google.com',
  // Microsoft
  'copilot.microsoft.com',
  // Perplexity
  'www.perplexity.ai',
  // Poe
  'poe.com',
  // DeepSeek
  'chat.deepseek.com',
  // Alibaba / Qwen
  'chat.qwenlm.ai',
  'tongyi.aliyun.com',
  // Mistral
  'chat.mistral.ai',
  // xAI
  'grok.com',
  // Cohere
  'coral.cohere.com',
  // HuggingFace
  'huggingface.co',
  // Meta
  'www.meta.ai',
  // You.com
  'you.com',
  // Inflection
  'pi.ai',
  // Le Chat (Mistral)
  'lechat.mistral.ai',
] as const;

/** manifest.json content_scripts.matches ile sync olmali */
export function domainToPattern(domain: string): string {
  return `https://${domain}/*`;
}

export const ENTITY_TYPES = [
  { type: 'TC_KIMLIK', label: 'TC Kimlik', risk: 'CRITICAL' },
  { type: 'KREDI_KARTI', label: 'Kredi Kartı', risk: 'CRITICAL' },
  { type: 'IBAN_TR', label: 'IBAN', risk: 'HIGH' },
  { type: 'VKN', label: 'VKN', risk: 'HIGH' },
  { type: 'PASAPORT_TR', label: 'Pasaport', risk: 'HIGH' },
  { type: 'TELEFON_TR', label: 'Telefon', risk: 'MEDIUM' },
  { type: 'EMAIL', label: 'E-posta', risk: 'MEDIUM' },
  { type: 'IP_ADRESI', label: 'IP Adresi', risk: 'LOW' },
  { type: 'PLAKA_TR', label: 'Plaka', risk: 'LOW' },
] as const;

export const RISK_COLORS: Record<string, string> = {
  CRITICAL: '#DC2626',
  HIGH: '#EA580C',
  MEDIUM: '#D97706',
  LOW: '#65A30D',
};

export const RISK_LABELS: Record<string, string> = {
  CRITICAL: 'Kritik',
  HIGH: 'Yüksek',
  MEDIUM: 'Orta',
  LOW: 'Düşük',
};

/** Varsayılan olarak devre dışı entity tipleri (düşük risk) */
export const DEFAULT_DISABLED_TYPES = ['IP_ADRESI', 'PLAKA_TR'];
