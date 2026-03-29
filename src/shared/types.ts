export interface GuardSettings {
  enabled: boolean;
  /** Tüm web sitelerinde çalış (varsayılan: false, sadece AI siteleri) */
  allSites: boolean;
  disabledTypes: string[];
  /** Kullanıcının manuel eklediği ek domainler */
  customDomains: string[];
  /** Kalıcı olarak devre dışı bırakılan domainler */
  disabledDomains: string[];
  /** Geçici olarak devre dışı bırakılan domainler (tab kapanınca sıfırlanır) */
  tempDisabledDomains: string[];
  stats: {
    totalScans: number;
    totalPiiFound: number;
    totalMasked: number;
  };
}
