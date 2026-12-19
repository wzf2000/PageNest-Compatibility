const t = cfg.text;
const node = (tag, text, cls) => {
  const element = document.createElement(tag);
  // WebKit can skip native controls on Tab and focus their panel on click.
  // The tab list sets its own active tab after creating the buttons.
  if (['a', 'button', 'input', 'select'].includes(tag)) element.tabIndex = 0;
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
  removal = null,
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
  forgetRemoval();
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
function confirmDeviceChange(view, opener, message, action, commit) {
  removal?.controller?.abort();
  const prompt = node('dialog', undefined, 'pn-reading-confirm');
  opener.focus({ preventScroll: true });
  if (!prompt.showModal) {
    if (confirm(message)) commit();
    return;
  }
  const explanation = node('p', message);
  explanation.id = view.id + '-confirm';
  prompt.setAttribute('aria-labelledby', explanation.id);
  const actions = node('div', undefined, 'pn-reading-actions');
  const cancel = button(t.cancel, () => prompt.close());
  cancel.autofocus = true;
  actions.append(
    cancel,
    button(action, () => {
      prompt.close();
      if (opener.isConnected) commit();
    }),
  );
  prompt.append(explanation, actions);
  prompt.addEventListener('close', () => prompt.remove(), { once: true });
  view.append(prompt);
  prompt.showModal();
}

async function resolveDevice(items, signal) {
  const response = await fetch(safeUrl(cfg.resolve), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: items.map((item) => item.id) }),
    credentials: 'omit',
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw Error();
  const data = await response.json();
  return new Map(data.items.map((item) => [item.id, item]));
}

function forgetRemoval(view) {
  if (!removal || (view && removal.view !== view)) return;
  removal.controller?.abort();
  (removal.bar.closest('.pn-reading-undo-row') || removal.bar).remove();
  removal = null;
}

function sameDevice(snapshot) {
  try {
    // A storage event from another tab may still be queued.
    return (
      storageOK &&
      device.enabled &&
      JSON.stringify(device) === snapshot &&
      localStorage.getItem(key) === snapshot
    );
  } catch {
    return false;
  }
}

function offerUndo(view, item, index) {
  const bar = node('div', undefined, 'pn-reading-undo');
  const status = node('span');
  status.setAttribute('role', 'status');
  const turn = deviceGeneration;
  const entry = { view, bar, index, snapshot: JSON.stringify(device), controller: null };
  removal = entry;
  const active = () =>
    removal === entry &&
    bar.isConnected &&
    !document.hidden &&
    !view.hidden &&
    !view.closest('.pn-reading-dialog:not([open])') &&
    turn === deviceGeneration;
  const expire = (message) => {
    status.textContent = message;
    if (document.activeElement === undo) {
      status.tabIndex = -1;
      status.focus({ preventScroll: true });
    }
    undo.remove();
  };
  const undo = button(t.undoDeviceRemoval, async () => {
    if (!active() || entry.controller) return;
    if (!sameDevice(entry.snapshot)) return expire(t.deviceChanged);
    const controller = new AbortController();
    entry.controller = controller;
    const timeout = setTimeout(() => controller.abort('timeout'), 15000);
    undo.focus({ preventScroll: true });
    undo.setAttribute('aria-disabled', 'true');
    status.textContent = t.loading;
    try {
      // Validate the proposed list in one public lookup. Never write the removed
      // ID first, and never replace the store with a captured list on success.
      const proposed = device.items.slice();
      proposed.splice(index, 0, item);
      const live = await resolveDevice(proposed, controller.signal);
      if (!active()) return;
      if (controller.signal.aborted) throw Error();
      if (!sameDevice(entry.snapshot)) return expire(t.deviceChanged);
      const article = live.get(item.id);
      if (!article) return expire(t.deviceRestricted);
      if (!Array.isArray(article.headings) || !article.url || typeof article.title !== 'string')
        throw Error();
      safeUrl(article.url);
      const filter = view.querySelector('.pn-reading-device-filter input');
      const target = document.activeElement === undo ? 'article-' + item.id : undefined;
      deviceGeneration++;
      device.items.splice(index, 0, item);
      device.items = device.items.filter((saved) => live.has(saved.id));
      deviceMessage = persist() ? t.deviceRestored : t.unavailable;
      renderDevice(target, filter?.value, live);
    } catch {
      if (active())
        status.textContent =
          controller.signal.aborted && controller.signal.reason !== 'timeout'
            ? t.deviceRemoved
            : t.undoCheckFailed;
    } finally {
      clearTimeout(timeout);
      entry.controller = null;
      undo.removeAttribute('aria-disabled');
    }
  });
  undo.dataset.pnUndo = '';
  bar.append(status, undo);
  view.querySelector('[data-pn-device-list]').after(bar);
  status.textContent = t.deviceRemoved;
}
// Only index the titles already checked for the open device tab. The rows keep
// their original links, order and removal actions, including the real resume item.
function addDeviceFilter(content, list, initialValue) {
  if (!t.filterTitles || list.children.length < 6 || !content.closest('.pn-reading-dialog[open]'))
    return;
  const normalize = (text) => text.normalize('NFKC').toLowerCase().trim();
  const rows = [...list.children].map((row) => ({
    row,
    title: normalize(row.querySelector('.pn-reading-item-title').textContent),
  }));
  const bar = node('div', undefined, 'pn-reading-device-filter');
  const input = node('input');
  input.type = 'search';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.autocapitalize = 'off';
  input.setAttribute('autocorrect', 'off');
  input.maxLength = 180;
  input.placeholder = t.filterTitles;
  input.setAttribute('aria-label', t.filterTitles);
  input.dataset.pnFocus = 'filter';
  const count = node('span');
  count.setAttribute('role', 'status');
  const empty = node('p', t.noMatchingTitles, 'pn-reading-empty');
  empty.hidden = true;
  const clear = button('×', reset);
  clear.title = t.clearTitleFilter;
  clear.setAttribute('aria-label', t.clearTitleFilter);
  let composing = false;
  let applied = '';
  function apply() {
    clear.hidden = !input.value;
    const query = normalize(input.value);
    if (query === applied) return;
    applied = query;
    const terms = query.split(/\s+/);
    let matches = 0;
    for (const { row, title } of rows) {
      const hidden = !terms.every((term) => title.includes(term));
      if (row.hidden !== hidden) row.hidden = hidden;
      if (!hidden) matches++;
    }
    list.hidden = !matches && !list.querySelector('.pn-reading-undo-row');
    empty.hidden = matches > 0;
    count.textContent = query ? `${matches} / ${rows.length}` : '';
  }
  function reset() {
    input.value = '';
    apply();
    input.focus({ preventScroll: true });
  }
  input.addEventListener('compositionstart', () => {
    composing = true;
  });
  input.addEventListener('compositionend', () => {
    composing = false;
    apply();
  });
  input.addEventListener('input', (event) => {
    if (!composing && !event.isComposing) apply();
  });
  bar.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || composing || event.isComposing || !input.value) return;
    event.preventDefault();
    event.stopPropagation();
    reset();
  });
  bar.append(input, count, clear);
  content.append(bar, empty);
  input.value = initialValue;
  apply();
  return input;
}
async function renderDevice(nextFocus, filterValue = '', verified) {
  const generation = ++resolving;
  const focused = document.activeElement;
  const focusedView = deviceViews.find((view) => view.contains(focused));
  const focusKey = nextFocus || focused?.dataset?.pnFocus;
  forgetRemoval();
  const findControl = (root) => root.querySelector(`[data-pn-focus="${CSS.escape(focusKey)}"]`);
  deviceViews.forEach((view) => {
    const managementOpen = view.querySelector('.pn-reading-management')?.open;
    const inDialog = !view.hidden && view.closest('.pn-reading-dialog[open]');
    const previousHeight =
      inDialog && view.querySelector('[data-pn-device-list]')?.getBoundingClientRect().height;
    view.replaceChildren();
    const label = node('label', undefined, 'pn-reading-consent'),
      toggle = node('input');
    toggle.type = 'checkbox';
    toggle.dataset.pnFocus = 'consent';
    toggle.checked = device.enabled;
    toggle.disabled = !storageOK;
    label.append(toggle, document.createTextNode(' ' + t.consent));
    const setEnabled = (enabled) => {
      deviceGeneration++;
      device = { enabled, items: enabled ? device.items : [] };
      if (persist()) {
        remember();
        deviceMessage = !storageOK
          ? t.unavailable
          : device.enabled
            ? t.deviceEnabled
            : t.deviceDisabled;
      } else deviceMessage = t.unavailable;
      renderDevice();
    };
    toggle.addEventListener('change', () => {
      if (!toggle.checked && device.items.length) {
        toggle.checked = true;
        confirmDeviceChange(
          view,
          toggle,
          t.confirmDeviceDisable || t.clear + '?',
          t.disableAndClear || t.clear,
          () => setEnabled(false),
        );
      } else setEnabled(toggle.checked);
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
        if (!device.items.length) return;
        const snapshot = JSON.stringify(device);
        const message = (t.confirmDeviceClear || t.clear + '?').replace(
          '%s',
          String(device.items.length),
        );
        confirmDeviceChange(view, clearButton, message, t.clear, () => {
          if (!sameDevice(snapshot)) {
            readDevice();
            deviceMessage = storageOK ? t.deviceChanged : t.unavailable;
          } else {
            clearTimeout(scrollTimer);
            deviceGeneration++;
            device.items = [];
            deviceMessage = persist() ? t.deviceCleared : t.unavailable;
          }
          renderDevice();
        });
      });
      clearButton.dataset.pnFocus = 'clear';
      if (!device.items.length) clearButton.setAttribute('aria-disabled', 'true');
      management.append(node('summary', t.manage), clearButton, node('p', t.deviceHelp));
      view.append(management);
    } else {
      content.append(node('p', storageOK ? t.devicePrompt : t.unavailable, 'pn-reading-empty'));
      view.append(help(t.deviceHelp));
    }
    if (device.enabled && !device.items.length)
      content.append(node('p', t.empty, 'pn-reading-empty'));
    let loading;
    if (device.enabled && device.items.length) {
      loading = node('p', t.loading);
      loading.setAttribute('role', 'status');
      if (inDialog) {
        // Keep scroll position without leaving unverified links in the dialog.
        const pending = node('div', undefined, 'pn-reading-pending');
        const later = view.closest('.pn-reading')?.dataset.pnView === 'later';
        const count = later
          ? device.items.filter((item) => item.later).length
          : device.items.length;
        pending.style.minHeight = previousHeight
          ? `${previousHeight}px`
          : `min(${count * 5}em, 60dvh)`;
        pending.append(loading);
        content.append(pending);
      } else content.append(loading);
    }
    if (view !== focusedView || !focusKey) return;
    const replacement = findControl(view);
    if (!replacement && loading) {
      // Carry the target across another refresh, but let the reader move away while waiting.
      loading.dataset.pnFocus = focusKey;
      loading.tabIndex = -1;
    }
    (replacement || loading || toggle).focus({ preventScroll: true });
  });
  if (!device.enabled || !device.items.length) return;
  try {
    const live = verified || (await resolveDevice(device.items));
    if (generation !== resolving || !device.enabled) return;
    if (removal && !sameDevice(removal.snapshot)) {
      readDevice();
      renderDevice();
      return;
    }
    // Invalid or newly restricted articles are removed without retaining titles or URLs.
    device.items = device.items.filter((item) => live.has(item.id));
    if (!verified && !persist()) {
      renderDevice();
      return;
    }
    deviceViews.forEach((view) => {
      const content = view.querySelector('[data-pn-device-list]');
      const restore = content.contains(document.activeElement);
      content.replaceChildren();
      // Opening a dialog or returning to this tab always runs a fresh public check.
      if (view.hidden || view.closest('.pn-reading-dialog:not([open])')) return;
      const later = view.closest('.pn-reading')?.dataset.pnView === 'later';
      const items = device.items.filter((item) => !later || item.later);
      const list = node('ul', undefined, 'pn-reading-device-items');
      const dates = new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
        month: 'short',
        day: 'numeric',
      });
      items.forEach((item, index) => {
        const current = live.get(item.id),
          li = node('li'),
          link = node('a', undefined, 'pn-reading-item-body');
        link.dataset.pnFocus = 'article-' + item.id;
        link.setAttribute('aria-label', current.title);
        link.href = safeUrl(
          current.url +
            (current.headings.includes(item.anchor) ? '#' + encodeURIComponent(item.anchor) : ''),
        );
        const resume = !later && index === 0;
        if (resume) {
          li.classList.add('pn-reading-continue');
          link.append(node('span', t.continue, 'pn-reading-kicker'));
        }
        const date = node('time', dates.format(item.time));
        date.dateTime = new Date(item.time).toISOString();
        link.setAttribute(
          'aria-description',
          resume ? t.continue + ' ' + date.textContent : date.textContent,
        );
        link.append(node('span', current.title, 'pn-reading-item-title'), date);
        const remove = button(t.remove, () => {
          const original = device.items.findIndex((saved) => saved.id === item.id);
          if (!remove.isConnected || original < 0 || !sameDevice(JSON.stringify(device))) {
            readDevice();
            renderDevice();
            return;
          }
          const removed = device.items[original];
          const visible = [...list.querySelectorAll('li:not([hidden]) button[data-pn-focus]')];
          const position = visible.indexOf(remove);
          const neighbor = visible[position + 1] || visible[position - 1];
          if (item.id === cfg.current?.id) clearTimeout(scrollTimer);
          deviceGeneration++;
          device.items = device.items.filter((saved) => saved.id !== item.id);
          const saved = persist();
          deviceMessage = saved ? '' : t.unavailable;
          const target = neighbor?.dataset.pnFocus || (filter?.value ? 'filter' : 'consent');
          renderDevice(document.activeElement === remove ? target : undefined, filter?.value);
          if (saved && t.undoDeviceRemoval) offerUndo(view, removed, original);
        });
        remove.dataset.pnFocus = 'remove-' + item.id;
        remove.setAttribute('aria-label', t.remove + ': ' + current.title);
        li.append(link, remove);
        list.append(li);
      });
      const filter = addDeviceFilter(content, list, filterValue);
      // Leave the undo action in the vacated row, outside the title filter's
      // result set. Another tap here must not remove the next article.
      if (removal?.view === view && items.length) {
        const row = node('li', undefined, 'pn-reading-undo-row');
        const preceding = device.items
          .slice(0, removal.index)
          .filter((item) => !later || item.later);
        row.setAttribute('role', 'presentation');
        row.append(removal.bar);
        list.insertBefore(row, list.children[preceding.length] || null);
        list.hidden = false;
      }
      content.append(items.length ? list : node('p', t.empty, 'pn-reading-empty'));
      if (restore) {
        const target = findControl(content);
        const fallback =
          content.querySelector('li:not([hidden]) a') || filter || view.querySelector('input');
        (target && !target.closest('[hidden]') ? target : fallback).focus();
      }
    });
  } catch {
    if (generation === resolving)
      deviceViews.forEach((view) => {
        const message = node('p', t.deviceLoadError);
        message.setAttribute('role', 'status');
        const retry = button(t.retry, () => renderDevice());
        retry.dataset.pnFocus = 'retry';
        const content = view.querySelector('[data-pn-device-list]');
        const restore = content.contains(document.activeElement);
        content.replaceChildren(message, retry);
        if (restore) retry.focus();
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
