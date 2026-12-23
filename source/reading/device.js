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
// A shortcode and the dialog share one public lookup, but never a search.
const deviceSearches = new Map();
const oldestFirst = new Set();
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
  const row = removal.bar.closest('.pn-reading-undo-row');
  removal.bar.remove();
  row?.remove();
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

// A batch may only toggle flags. A stale lookup must never prune the rest
// of the list, change its order, or restore an old copy of the device state.
function updateLater(entries, live, later) {
  const items = new Map(device.items.map((item) => [item.id, item]));
  if (items.size !== device.items.length) return false;
  for (const item of device.items) {
    const article = live.get(item.id);
    if (!article) return false;
    if (!Array.isArray(article.headings) || !article.url || typeof article.title !== 'string')
      throw Error();
    safeUrl(article.url);
  }
  for (const { id, title, chapter } of entries) {
    const item = items.get(id);
    const article = live.get(id);
    if (
      !item ||
      item.later === later ||
      article.title !== title ||
      (!!item.anchor && article.headings.includes(item.anchor)) !== chapter
    )
      return false;
  }
  for (const { id } of entries) items.get(id).later = later;
  deviceGeneration++;
  return true;
}

function offerUndo(view, { item, index, moved, filters }) {
  const bar = node('div', undefined, 'pn-reading-undo');
  const status = node('span');
  status.setAttribute('role', 'status');
  const turn = deviceGeneration;
  const message = moved ? t.laterMoved.replace('%s', String(moved.length)) : t.deviceRemoved;
  const entry = {
    view,
    bar,
    index,
    time: item?.time,
    snapshot: JSON.stringify(device),
    controller: null,
  };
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
      if (!moved) proposed.splice(index, 0, item);
      const live = await resolveDevice(proposed, controller.signal);
      if (!active()) return;
      if (controller.signal.aborted) throw Error();
      if (!sameDevice(entry.snapshot)) return expire(t.deviceChanged);
      const target =
        document.activeElement === undo ? 'article-' + (moved ? moved[0] : item).id : undefined;
      if (moved) {
        if (!updateLater(moved, live, true)) return deviceLoadFailure(true);
        if (filters && !deviceSearches.has(view)) deviceSearches.set(view, filters);
      } else {
        const article = live.get(item.id);
        if (!article) return expire(t.deviceRestricted);
        if (!Array.isArray(article.headings) || !article.url || typeof article.title !== 'string')
          throw Error();
        safeUrl(article.url);
        deviceGeneration++;
        device.items.splice(index, 0, item);
        device.items = device.items.filter((saved) => live.has(saved.id));
      }
      deviceMessage = persist() ? (moved ? t.laterRestored : t.deviceRestored) : t.unavailable;
      renderDevice(target, live);
    } catch {
      if (active())
        status.textContent =
          controller.signal.aborted && controller.signal.reason !== 'timeout'
            ? message
            : t.undoCheckFailed;
    } finally {
      clearTimeout(timeout);
      entry.controller = null;
      undo.removeAttribute('aria-disabled');
    }
  });
  undo.dataset.pnUndo = '';
  bar.append(status, undo);
  const content = view.querySelector('[data-pn-device-list]');
  if (moved) {
    status.id = view.id + '-moved';
    undo.setAttribute('aria-describedby', status.id);
    content.prepend(bar);
  } else content.after(bar);
  status.textContent = message;
  if (moved) undo.focus();
}

function dismissLaterPicker(root = document) {
  root.querySelector('.pn-reading-batch[open]')?.close();
}

function laterOrganizer(view, rows) {
  const bar = node('div', undefined, 'pn-reading-actions pn-reading-organize');
  const opener = button(t.organizeLater, open);
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.dataset.pnFocus = 'organize';
  bar.append(opener, node('span', t.keepPosition));
  return bar;

  function open() {
    const visible = ({ row, saved }) =>
      saved && !row.hidden && view.contains(row) && row.getClientRects().length;
    const scope = rows.filter(visible);
    if (!scope.length) return;
    removal?.controller?.abort();
    const filters = deviceSearches.get(view);
    const oldest = oldestFirst.has(view);
    const turn = deviceGeneration;
    const snapshot = JSON.stringify(device);
    const picker = node('dialog', undefined, 'pn-reading-batch');
    const title = node('strong', t.organizeLater);
    const hint = node('div', t.laterScope, 'pn-reading-hint');
    title.id = view.id + '-batch';
    hint.id = title.id + '-hint';
    picker.setAttribute('aria-labelledby', title.id);
    picker.setAttribute('aria-describedby', hint.id);
    const status = node('div');
    status.setAttribute('role', 'status');
    const choices = node('div', undefined, 'pn-reading-choices');
    const actions = node('div', undefined, 'pn-reading-actions');
    const cancel = button(t.cancel, () => picker.close());
    const move = button('', commit);
    const checkbox = (parent, text) => {
      const label = node('label');
      const input = node('input');
      input.type = 'checkbox';
      label.append(input, node('span', text));
      parent.append(label);
      return input;
    };
    picker.append(title, hint);
    const all = checkbox(picker, t.selectShown.replace('%s', String(scope.length)));
    all.autofocus = true;
    const boxes = scope.map((entry) => checkbox(choices, entry.title));
    const selected = () => scope.filter((entry, index) => boxes[index].checked);
    const update = () => {
      const count = selected().length;
      all.checked = count === scope.length;
      all.indeterminate = count > 0 && !all.checked;
      move.disabled = !count;
      move.textContent = t.moveLater.replace('%s', String(count));
    };
    all.addEventListener('change', () => {
      boxes.forEach((box) => {
        box.checked = all.checked;
      });
      update();
    });
    choices.addEventListener('change', update);
    // Reach the footer of a long selection without tabbing through every title.
    picker.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
      if (!event.target.matches('input') || !['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      (event.key === 'Home' ? all : boxes[boxes.length - 1]).focus();
    });
    update();
    actions.append(cancel, move);
    picker.append(choices, status, actions);
    let controller;
    picker.addEventListener(
      'close',
      () => {
        controller?.abort();
        picker.remove();
      },
      { once: true },
    );
    opener.focus({ preventScroll: true });
    view.append(picker);
    picker.showModal();

    function active() {
      return (
        picker.open &&
        picker.isConnected &&
        !document.hidden &&
        !view.hidden &&
        !view.closest('.pn-reading-dialog:not([open])') &&
        view.closest('.pn-reading')?.dataset.pnView === 'later'
      );
    }
    function sameScope() {
      return (
        turn === deviceGeneration &&
        sameDevice(snapshot) &&
        filters === deviceSearches.get(view) &&
        oldest === oldestFirst.has(view) &&
        scope.every(visible)
      );
    }
    function stale() {
      picker.close();
      deviceLoadFailure(true);
    }
    async function commit() {
      if (controller || !active()) return;
      // Bind to the verified row objects, never to values supplied by the DOM.
      const moved = selected().map(({ id, title, chapter }) => ({ id, title, chapter }));
      if (!moved.length) return;
      if (!sameScope()) return stale();
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      move.focus({ preventScroll: true });
      move.setAttribute('aria-disabled', 'true');
      for (const box of [all, ...boxes]) box.disabled = true;
      status.textContent = t.loading;
      try {
        const live = await resolveDevice(device.items, controller.signal);
        if (!active()) return;
        if (controller.signal.aborted) throw Error();
        if (!sameScope() || !updateLater(moved, live, false)) return stale();
        picker.close();
        const saved = persist();
        deviceMessage = saved ? '' : t.unavailable;
        renderDevice(undefined, live);
        if (saved) offerUndo(view, { moved, filters: deviceSearches.has(view) ? null : filters });
      } catch {
        if (active()) status.textContent = t.deviceLoadError;
      } finally {
        clearTimeout(timeout);
        controller = null;
        move.removeAttribute('aria-disabled');
        for (const box of [all, ...boxes]) box.disabled = false;
      }
    }
  }
}

// Only move the verified nodes. Keep the original store and its undo indices intact.
function deviceOrder(view, list, rows) {
  const field = node('div', undefined, 'pn-reading-kind pn-reading-order');
  const order = node('select');
  order.dataset.pnFocus = 'order';
  order.setAttribute('aria-label', t.deviceOrder);
  for (const [value, label] of [
    ['newest', t.newestFirst],
    ['oldest', t.oldestFirst],
  ]) {
    const option = node('option', label);
    option.value = value;
    order.append(option);
  }
  order.value = oldestFirst.has(view) ? 'oldest' : 'newest';
  function arrange() {
    const direction = order.value === 'oldest' ? 1 : -1;
    // Equal timestamps retain their source order. Undated rows always come last.
    rows.sort((a, b) =>
      a.time > 0 && b.time > 0
        ? direction * (a.time - b.time)
        : Number(b.time > 0) - Number(a.time > 0),
    );
    // A new position may have expired the undo action while the list stayed open.
    const nodes = rows
      .filter((entry) => !entry.undo || entry.row.firstChild)
      .map((entry) => entry.row);
    list.replaceChildren(...nodes);
  }
  order.addEventListener('change', () => {
    if (!order.isConnected) return;
    if (order.value === 'oldest') oldestFirst.add(view);
    else oldestFirst.delete(view);
    arrange();
  });
  field.append(order);
  arrange();
  return field;
}

// Filter the already verified rows in place. A saved chapter is not a read receipt.
function addDeviceFilter(view, content, list, rows, later, organize, order) {
  const filters = deviceSearches.get(view) || {};
  const normalize = (text) => text.normalize('NFKC').toLowerCase().trim();
  const bar = node('div', undefined, 'pn-reading-device-filter');
  const input = node('input');
  input.type = 'search';
  input.enterKeyHint = 'next';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.autocapitalize = 'off';
  input.setAttribute('autocorrect', 'off');
  input.maxLength = 180;
  input.placeholder = t.filterTitles;
  input.setAttribute('aria-label', t.filterTitles);
  input.dataset.pnFocus = 'filter';
  const kind = node('select');
  kind.setAttribute('aria-label', t.deviceKind);
  kind.dataset.pnFocus = 'kind';
  const choices = [['', t.all, () => true]];
  if (!later) {
    choices.push(
      ['later', t.later, (entry) => entry.saved],
      ['other', t.notLater, (entry) => !entry.saved],
    );
  }
  choices.push(
    ['chapter', t.withChapter, (entry) => entry.chapter],
    ['start', t.fromStart, (entry) => !entry.chapter],
  );
  for (const [value, label] of choices) {
    const option = node('option', label);
    option.value = value;
    option.selected = value === filters.kind;
    kind.append(option);
  }
  const count = node('span', '', 'pn-reading-count');
  count.setAttribute('role', 'status');
  const empty = node('p', t.noMatchingTitles, 'pn-reading-empty');
  empty.hidden = true;
  const clear = button(t.resetFilter || '×', reset);
  clear.setAttribute('aria-label', t.resetFilter || t.clearTitleFilter);
  let composing = false;
  let applied = '';
  let selected = '';
  const updateCount = (n) => {
    count.textContent =
      applied || selected
        ? `${n} / ${rows.length}`
        : (t.deviceTotal || '%s').replace('%s', String(n));
  };
  updateCount(rows.length);
  function apply() {
    if (!bar.isConnected) return;
    clear.disabled = !input.value && !kind.value;
    if (clear.disabled) deviceSearches.delete(view);
    else deviceSearches.set(view, { query: input.value, kind: kind.value });
    const query = normalize(input.value);
    if (query === applied && kind.value === selected) return;
    applied = query;
    selected = kind.value;
    const include = choices[kind.selectedIndex][2];
    const terms = query ? query.split(/\s+/) : [];
    let matches = 0;
    for (const entry of rows) {
      const { row } = entry;
      let hidden = !include(entry);
      if (!hidden && query) {
        entry.normalized ??= normalize(entry.title);
        hidden = !terms.every((term) => entry.normalized.includes(term));
      }
      if (row.hidden !== hidden) row.hidden = hidden;
      if (!hidden) matches++;
    }
    list.hidden = !matches && !list.querySelector('.pn-reading-undo-row');
    empty.hidden = matches > 0;
    if (organize) organize.hidden = !matches;
    if (!matches) empty.textContent = selected ? t.noDeviceMatches : t.noMatchingTitles;
    updateCount(matches);
  }
  function reset() {
    input.value = '';
    kind.value = '';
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
  kind.addEventListener('change', apply);
  bar.addEventListener('keydown', (event) => {
    if (composing || event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter' && event.target === input) {
      event.preventDefault();
      const first = list.querySelector('li:not([hidden]) a');
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      return;
    }
    if (event.key !== 'Escape' || (!input.value && !kind.value)) return;
    event.preventDefault();
    event.stopPropagation();
    reset();
  });
  bar.append(input, count, clear);
  const options = node('div', undefined, 'pn-reading-options');
  if (t.deviceKind) {
    const field = node('div', undefined, 'pn-reading-kind');
    field.append(kind);
    options.append(field);
  }
  if (order) options.append(order);
  if (options.childElementCount) bar.append(options);
  content.append(bar, empty);
  input.value = filters.query || '';
  apply();
  connectDeviceSearch(input, list);
  return input;
}
async function renderDevice(nextFocus, verified) {
  const generation = ++resolving;
  dismissLaterPicker();
  const focused = document.activeElement;
  const focusedView = deviceViews.find((view) => view.contains(focused));
  const focusKey = nextFocus || focused?.dataset?.pnFocus;
  disconnectDeviceSearch?.();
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
  if (!device.enabled || !device.items.length) {
    deviceSearches.clear();
    oldestFirst.clear();
    return;
  }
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
      // Don't drop an active search if removing a result takes the tab from six to five.
      if (!items.length) deviceSearches.delete(view);
      const searchable = t.filterTitles && (items.length >= 6 || deviceSearches.has(view));
      const canOrganize =
        later && items.length && t.organizeLater && window.HTMLDialogElement?.prototype.showModal;
      const rows = [];
      const locale = document.documentElement.lang || undefined;
      const dates = new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
      });
      const thisYear = new Date().getFullYear();
      let olderDates;
      items.forEach((item, index) => {
        const current = live.get(item.id),
          li = node('li'),
          link = node('a', undefined, 'pn-reading-item-body');
        link.dataset.pnFocus = 'article-' + item.id;
        link.setAttribute('aria-label', current.title);
        const chapter = !!item.anchor && current.headings.includes(item.anchor);
        link.href = safeUrl(current.url + (chapter ? '#' + encodeURIComponent(item.anchor) : ''));
        rows.push({
          row: li,
          id: item.id,
          time: item.time,
          title: current.title,
          saved: item.later,
          chapter,
        });
        const resume = !later && index === 0;
        if (resume) {
          li.classList.add('pn-reading-continue');
          link.append(node('span', t.continue, 'pn-reading-kicker'));
        }
        const known = item.time > 0;
        const date = known ? node('time') : node('span', t.noReadingDate, 'pn-reading-date');
        if (known) {
          const instant = new Date(item.time);
          const formatter =
            instant.getFullYear() === thisYear
              ? dates
              : (olderDates ??= new Intl.DateTimeFormat(locale, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                }));
          date.textContent = formatter.format(instant);
          date.dateTime = instant.toISOString();
        }
        const meta = !later && item.later ? node('span', undefined, 'pn-reading-item-meta') : date;
        if (meta !== date) meta.append(date, ' · ' + t.later);
        link.setAttribute(
          'aria-description',
          resume ? t.continue + ' ' + meta.textContent : meta.textContent,
        );
        link.append(node('span', current.title, 'pn-reading-item-title'), meta);
        const removeLabel = later && t.removeRecord ? t.removeRecord : t.remove;
        const remove = button(removeLabel, () => {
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
          const target =
            neighbor?.dataset.pnFocus || (deviceSearches.has(view) ? 'filter' : 'consent');
          renderDevice(document.activeElement === remove ? target : undefined);
          if (saved && t.undoDeviceRemoval) offerUndo(view, { item: removed, index: original });
        });
        remove.dataset.pnFocus = 'remove-' + item.id;
        remove.setAttribute('aria-label', removeLabel + ': ' + current.title);
        li.append(link, remove);
      });
      // Leave the undo action in the vacated row, outside the title filter's
      // result set. Another tap here must not remove the next article.
      if (removal?.view === view && items.length) {
        const row = node('li', undefined, 'pn-reading-undo-row');
        const preceding = device.items
          .slice(0, removal.index)
          .filter((item) => !later || item.later);
        row.setAttribute('role', 'presentation');
        row.append(removal.bar);
        rows.splice(preceding.length, 0, { row, time: removal.time, undo: true });
      }
      const order = t.deviceOrder && rows.length > 1 && deviceOrder(view, list, rows);
      if (!order) list.append(...rows.map((entry) => entry.row));
      const organize = canOrganize && laterOrganizer(view, rows);
      const filter =
        searchable &&
        addDeviceFilter(
          view,
          content,
          list,
          rows.filter((entry) => !entry.undo),
          later,
          organize,
          order,
        );
      if (order && !searchable) {
        if (organize) organize.prepend(order);
        else content.append(order);
      }
      if (organize) content.append(organize);
      content.append(items.length ? list : node('p', t.empty, 'pn-reading-empty'));
      if (restore) {
        const target = findControl(content);
        const fallback =
          content.querySelector('li:not([hidden]) a') || filter || view.querySelector('input');
        (target && !target.closest('[hidden]') ? target : fallback).focus();
      }
    });
  } catch {
    if (generation === resolving) deviceLoadFailure();
  }
}
function deviceLoadFailure(changed = false) {
  disconnectDeviceSearch?.();
  if (changed) forgetRemoval();
  deviceViews.forEach((view) => {
    const message = node('p', changed ? t.laterChanged : t.deviceLoadError);
    message.setAttribute('role', 'status');
    const retry = button(t.retry, () => {
      if (changed) readDevice();
      renderDevice();
    });
    retry.dataset.pnFocus = 'retry';
    const content = view.querySelector('[data-pn-device-list]');
    const restore = content.contains(document.activeElement);
    content.replaceChildren(message, retry);
    if (restore) retry.focus();
  });
}
addEventListener('storage', (event) => {
  if (event.key !== key && event.key !== null) return;
  deviceGeneration++;
  deviceSearches.clear();
  oldestFirst.clear();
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
