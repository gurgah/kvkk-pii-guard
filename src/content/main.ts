import { initPasteInterceptor } from './paste-interceptor.js';

// Çift yükleme koruması (allSites modunda dinamik inject edildiğinde)
if (!(window as any).__kvkkPiiGuardLoaded) {
  (window as any).__kvkkPiiGuardLoaded = true;
  initPasteInterceptor();
}
