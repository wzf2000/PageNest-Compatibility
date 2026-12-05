const t = cfg.text;
const node = (tag, text, cls) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (cls) element.className = cls;
  return element;
};
const button = (text, run) => {
  const element = node('button', text);
  element.type = 'button';
  element.addEventListener('click', run);
  return element;
};
const safeUrl = (value) => {
  const url = new URL(value, location.href);
  if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) throw Error();
  return url.href;
};
const help = (text) => {
  const details = node('details', undefined, 'pn-reading-help');
  details.append(node('summary', t.help), node('p', text));
  return details;
};
const key = 'pagenest.reading.v1';
let device = { enabled: false, items: [] },
  storageOK = true,
  resolving = 0,
  deviceGeneration = 0,
  sync = null;
function readDevice() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    device = { enabled: saved?.enabled === true, items: [] };
    if (device.enabled && Array.isArray(saved.items)) {
      device.items = saved.items
        .slice(0, 100)
        .filter(
          (item) =>
            Number.isInteger(item.id) &&
            item.id > 0 &&
            Number.isFinite(item.time) &&
            Number.isFinite(new Date(item.time).getTime()),
        )
        .map((item) => ({
          id: item.id,
          time: item.time,
          later: item.later === true,
          anchor: typeof item.anchor === 'string' ? item.anchor.slice(0, 200) : '',
        }));
    }
  } catch {
    device = { enabled: false, items: [] };
    storageOK = false;
  }
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(device));
    return true;
  } catch {
    device = { enabled: false, items: [] };
    storageOK = false;
    return false;
  }
}
readDevice();
function remember(later = false) {
  if (!device.enabled || !cfg.current || !storageOK) return false;
  deviceGeneration++;
  const old = device.items.find((item) => item.id === cfg.current.id);
  const body = document.querySelector('.pagenest-article-body, .entry-content');
  let anchor = '';
  for (const id of cfg.current.headings) {
    const heading = document.getElementById(id);
    if (
      heading &&
      body?.contains(heading) &&
      heading.getBoundingClientRect().top < innerHeight * 0.45
    )
      anchor = id;
  }
  device.items = [
    { id: cfg.current.id, time: Date.now(), later: later || old?.later === true, anchor },
    ...device.items.filter((item) => item.id !== cfg.current.id),
  ].slice(0, 100);
  const saved = persist();
  if (saved) sync?.record();
  return saved;
}
if (device.enabled) remember();
let scrollTimer;
addEventListener(
  'scroll',
  () => {
    clearTimeout(scrollTimer);
    if (device.enabled) scrollTimer = setTimeout(() => remember(), 1200);
  },
  { passive: true },
);
const deviceViews = [...document.querySelectorAll('[data-pn-device]')];
let deviceMessage = '';
async function renderDevice() {
  const generation = ++resolving;
  const restore = new Map();
  deviceViews.forEach((view) => {
    const focused = view.contains(document.activeElement) ? document.activeElement : null;
    const focusKey = focused?.dataset.pnFocus;
    const managementOpen = view.querySelector('.pn-reading-management')?.open;
    if (focusKey) restore.set(view, focusKey);
    view.replaceChildren();
    const label = node('label', undefined, 'pn-reading-consent'),
      toggle = node('input');
    toggle.type = 'checkbox';
    toggle.dataset.pnFocus = 'consent';
    toggle.checked = device.enabled;
    toggle.disabled = !storageOK;
    label.append(toggle, document.createTextNode(' ' + t.consent));
    toggle.addEventListener('change', () => {
      deviceGeneration++;
      device = { enabled: toggle.checked, items: toggle.checked ? device.items : [] };
      if (persist()) {
        remember();
        deviceMessage = !storageOK
          ? t.unavailable
          : device.enabled
            ? t.deviceEnabled
            : t.deviceDisabled;
      } else deviceMessage = t.unavailable;
      renderDevice();
    });
    const feedback = node('p', deviceMessage, 'pn-reading-hint');
    feedback.setAttribute('role', 'status');
    view.append(
      label,
      node('p', storageOK ? t.deviceSummary : t.unavailable, 'pn-reading-hint'),
      feedback,
    );
    const content = node('div', undefined, 'pn-reading-device-list');
    content.dataset.pnDeviceList = '';
    view.append(content);
    if (device.enabled) {
      const management = node('details', undefined, 'pn-reading-management');
      management.open = Boolean(managementOpen);
      const clearButton = button(t.clear, () => {
        deviceGeneration++;
        device.items = [];
        persist();
        deviceMessage = storageOK ? t.deviceCleared : t.unavailable;
        renderDevice();
      });
      clearButton.dataset.pnFocus = 'clear';
      management.append(node('summary', t.manage), clearButton, node('p', t.deviceHelp));
      view.append(management);
    } else {
      content.append(node('p', storageOK ? t.devicePrompt : t.unavailable, 'pn-reading-empty'));
      view.append(help(t.deviceHelp));
    }
    if (device.enabled && !device.items.length)
      content.append(node('p', t.empty, 'pn-reading-empty'));
    if (focusKey) {
      const replacement = view.querySelector(`[data-pn-focus="${focusKey}"]`);
      if (replacement) replacement.focus({ preventScroll: true });
      else if (!device.items.length) toggle.focus({ preventScroll: true });
    }
  });
  if (!device.enabled || !device.items.length) return;
  deviceViews.forEach((view) => {
    const message = node('p', t.loading);
    message.setAttribute('role', 'status');
    view.querySelector('[data-pn-device-list]').replaceChildren(message);
  });
  try {
    const response = await fetch(safeUrl(cfg.resolve), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: device.items.map((item) => item.id) }),
      credentials: 'omit',
      cache: 'no-store',
    });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (generation !== resolving || !device.enabled) return;
    const live = new Map(data.items.map((item) => [item.id, item]));
    // Invalid or newly restricted articles are removed without retaining titles or URLs.
    device.items = device.items.filter((item) => live.has(item.id));
    if (!persist()) {
      renderDevice();
      return;
    }
    deviceViews.forEach((view) => {
      const content = view.querySelector('[data-pn-device-list]');
      content.replaceChildren();
      const later = view.closest('.pn-reading')?.dataset.pnView === 'later';
      const items = device.items.filter((item) => !later || item.later);
      const list = node('ul', undefined, 'pn-reading-device-items');
      items.forEach((item, index) => {
        const current = live.get(item.id),
          li = node('li'),
          body = node('div', undefined, 'pn-reading-item-body'),
          link = node('a', current.title);
        link.dataset.pnFocus = 'article-' + item.id;
        link.href = safeUrl(
          current.url +
            (current.headings.includes(item.anchor) ? '#' + encodeURIComponent(item.anchor) : ''),
        );
        if (!later && index === 0) {
          li.classList.add('pn-reading-continue');
          body.append(node('span', t.continue, 'pn-reading-kicker'));
        }
        const date = node(
          'time',
          new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
            month: 'short',
            day: 'numeric',
          }).format(item.time),
        );
        date.dateTime = new Date(item.time).toISOString();
        body.append(link, date);
        const remove = button(t.remove, () => {
          deviceGeneration++;
          device.items = device.items.filter((saved) => saved.id !== item.id);
          persist();
          renderDevice();
        });
        remove.dataset.pnFocus = 'remove-' + item.id;
        remove.setAttribute('aria-label', t.remove + ': ' + current.title);
        li.append(body, remove);
        list.append(li);
      });
      content.append(items.length ? list : node('p', t.empty, 'pn-reading-empty'));
      if (restore.has(view) && document.activeElement === document.body && !view.hidden) {
        (content.querySelector('a') || view.querySelector('input'))?.focus({
          preventScroll: true,
        });
      }
    });
  } catch {
    if (generation === resolving)
      deviceViews.forEach((view) => {
        const message = node('p', t.deviceLoadError);
        message.setAttribute('role', 'status');
        const retry = button(t.retry, () => renderDevice());
        retry.dataset.pnFocus = 'retry';
        view.querySelector('[data-pn-device-list]').replaceChildren(message, retry);
        if (restore.has(view) && document.activeElement === document.body && !view.hidden)
          retry.focus({ preventScroll: true });
      });
  }
}
addEventListener('storage', (event) => {
  if (event.key !== key && event.key !== null) return;
  deviceGeneration++;
  readDevice();
  renderDevice();
});
document.querySelectorAll('[data-pn-save-later]').forEach((control) => {
  control.hidden = false;
  control.addEventListener('click', () => {
    const saved = remember(true);
    document.querySelectorAll('[data-pn-later-status]').forEach((status) => {
      status.textContent = saved ? t.savedLater : storageOK ? t.enableFirst : t.unavailable;
    });
    renderDevice();
  });
});
