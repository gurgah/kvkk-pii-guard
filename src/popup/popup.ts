import { ENTITY_TYPES, RISK_LABELS, AI_DOMAINS } from '../shared/constants.js';
import {
  getSettings,
  updateSettings,
  enableDomain,
  addCustomDomain,
  removeCustomDomain,
} from '../shared/storage.js';
import type { GuardSettings } from '../shared/types.js';

async function render(): Promise<void> {
  const settings = await getSettings();

  // Ana toggle
  const toggle = document.getElementById('enabled-toggle') as HTMLInputElement;
  toggle.checked = settings.enabled;
  toggle.addEventListener('change', () => {
    updateSettings({ enabled: toggle.checked });
  });

  // Tüm siteler toggle
  const allSitesToggle = document.getElementById(
    'all-sites-toggle',
  ) as HTMLInputElement;
  allSitesToggle.checked = settings.allSites;
  allSitesToggle.addEventListener('change', async () => {
    if (allSitesToggle.checked) {
      const granted = await chrome.permissions.request({
        origins: ['https://*/*'],
      });
      if (!granted) {
        allSitesToggle.checked = false;
        return;
      }
    } else {
      await chrome.permissions.remove({ origins: ['https://*/*'] });
    }
    await updateSettings({ allSites: allSitesToggle.checked });
  });

  renderEntityList(settings);
  renderDomainList(settings);
  renderDisabledDomains(settings);
  renderStats(settings);
  setupAddDomain(settings);
}

function renderEntityList(settings: GuardSettings): void {
  const list = document.getElementById('entity-list')!;
  list.innerHTML = '';

  for (const entity of ENTITY_TYPES) {
    const row = document.createElement('div');
    row.className = 'entity-row';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `entity-${entity.type}`;
    checkbox.checked = !settings.disabledTypes.includes(entity.type);
    checkbox.addEventListener('change', async () => {
      const current = await getSettings();
      const disabled = new Set(current.disabledTypes);
      if (checkbox.checked) {
        disabled.delete(entity.type);
      } else {
        disabled.add(entity.type);
      }
      await updateSettings({ disabledTypes: [...disabled] });
    });

    const label = document.createElement('label');
    label.htmlFor = `entity-${entity.type}`;
    label.textContent = entity.label;

    const badge = document.createElement('span');
    badge.className = `risk-badge risk-${entity.risk}`;
    badge.textContent = RISK_LABELS[entity.risk];

    row.appendChild(checkbox);
    row.appendChild(label);
    row.appendChild(badge);
    list.appendChild(row);
  }
}

function renderDomainList(settings: GuardSettings): void {
  const container = document.getElementById('custom-domains')!;
  container.innerHTML = '';

  // Varsayılan AI domainleri
  for (const domain of AI_DOMAINS) {
    const row = document.createElement('div');
    row.className = 'domain-row';

    const name = document.createElement('span');
    name.className = 'domain-name';
    name.textContent = domain;

    const tag = document.createElement('span');
    tag.className = 'domain-type default';
    tag.textContent = 'varsayılan';

    row.appendChild(name);
    row.appendChild(tag);
    container.appendChild(row);
  }

  // Kullanıcının eklediği domainler
  for (const domain of settings.customDomains) {
    const row = document.createElement('div');
    row.className = 'domain-row';

    const name = document.createElement('span');
    name.className = 'domain-name';
    name.textContent = domain;

    const tag = document.createElement('span');
    tag.className = 'domain-type custom';
    tag.textContent = 'özel';

    const btnRemove = document.createElement('button');
    btnRemove.className = 'btn-remove';
    btnRemove.textContent = 'Kaldır';
    btnRemove.addEventListener('click', async () => {
      await removeCustomDomain(domain);
      const updated = await getSettings();
      renderDomainList(updated);
    });

    row.appendChild(name);
    row.appendChild(tag);
    row.appendChild(btnRemove);
    container.appendChild(row);
  }
}

function setupAddDomain(settings: GuardSettings): void {
  const input = document.getElementById('new-domain-input') as HTMLInputElement;
  const btn = document.getElementById('add-domain-btn')!;

  async function addDomain(): Promise<void> {
    let domain = input.value.trim().toLowerCase();
    if (!domain) return;

    // https:// veya http:// varsa kaldır
    domain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (!domain || domain.includes(' ')) return;

    // Zaten var mı?
    const allDomains = [...(AI_DOMAINS as readonly string[])];
    const current = await getSettings();
    if (
      allDomains.includes(domain) ||
      current.customDomains.includes(domain)
    ) {
      input.value = '';
      return;
    }

    await addCustomDomain(domain);

    // İzin iste (content script inject edebilmek için)
    try {
      await chrome.permissions.request({
        origins: [`https://${domain}/*`],
      });
    } catch {
      // Kullanıcı reddettiyse domain yine de listede kalır
    }

    input.value = '';
    const updated = await getSettings();
    renderDomainList(updated);
  }

  btn.addEventListener('click', addDomain);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addDomain();
  });
}

function renderDisabledDomains(settings: GuardSettings): void {
  const container = document.getElementById('disabled-domains')!;
  const section = document.getElementById('disabled-section')!;

  const allDisabled = [
    ...settings.disabledDomains.map((d) => ({ domain: d, temp: false })),
    ...settings.tempDisabledDomains.map((d) => ({ domain: d, temp: true })),
  ];

  if (allDisabled.length === 0) {
    section.style.display = 'none';
    return;
  }

  section.style.display = '';
  container.innerHTML = '';

  for (const item of allDisabled) {
    const row = document.createElement('div');
    row.className = 'domain-row';

    const name = document.createElement('span');
    name.className = 'domain-name';
    name.textContent = item.domain;

    const typeLabel = document.createElement('span');
    typeLabel.className = `domain-type ${item.temp ? 'temp' : 'perm'}`;
    typeLabel.textContent = item.temp ? 'geçici' : 'kalıcı';

    const btnEnable = document.createElement('button');
    btnEnable.className = 'btn-enable';
    btnEnable.textContent = 'Etkinleştir';
    btnEnable.addEventListener('click', async () => {
      await enableDomain(item.domain);
      const updated = await getSettings();
      renderDisabledDomains(updated);
    });

    row.appendChild(name);
    row.appendChild(typeLabel);
    row.appendChild(btnEnable);
    container.appendChild(row);
  }
}

function renderStats(settings: GuardSettings): void {
  const container = document.getElementById('stats')!;
  container.innerHTML = '';

  const items = [
    { label: 'Tarama', value: settings.stats.totalScans },
    { label: 'PII', value: settings.stats.totalPiiFound },
    { label: 'Maskeleme', value: settings.stats.totalMasked },
  ];

  for (const item of items) {
    const el = document.createElement('div');
    el.className = 'stat-item';
    el.innerHTML = `${item.label}: <span class="stat-value">${item.value}</span>`;
    container.appendChild(el);
  }
}

render();
