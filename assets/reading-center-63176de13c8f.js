// Generated from source/reading by build-assets.py.
(() => {
  'use strict';
  const cfg = window.PageNestReading;
  if (!cfg) return;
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

  // Split only the schema-1 notes array. Native JSON.parse validates each value and
  // the complete outer object; no record is retained between file passes.
  async function scanBackup(file, visit, check) {
    const problem = (backup) => Object.assign(Error(), { backup });
    const parse = (text) => {
      try {
        return JSON.parse(text);
      } catch {
        throw problem('invalid');
      }
    };
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let shell = '',
      value = '',
      key = '',
      keyToken = '',
      previous = '',
      depth = 0,
      quoted = false,
      escaped = false,
      keyQuoted = false,
      inNotes = false,
      found = false,
      afterComma = false,
      count = 0;
    const accept = async () => {
      const note = parse(value);
      value = '';
      // Account for the actual compact REST envelope, including UTF-8 expansion.
      if (new TextEncoder().encode(JSON.stringify({ schema: 1, notes: [note] })).length > 5000000)
        throw problem('tooLarge');
      check();
      await visit(note, ++count);
    };
    for (let offset = 0; offset < file.size; offset += 65536) {
      check();
      const end = Math.min(offset + 65536, file.size);
      let buffer, chunk;
      try {
        buffer = await file.slice(offset, end).arrayBuffer();
      } catch {
        check();
        throw problem('unreadable');
      }
      check();
      try {
        chunk = decoder.decode(buffer, { stream: end < file.size });
      } catch {
        throw problem('invalid');
      }
      check();
      for (const char of chunk) {
        if (inNotes && !quoted && depth === 2 && (char === ',' || char === ']')) {
          if (/[^ \t\r\n]/.test(value)) await accept();
          else if (char === ',' || afterComma) throw problem('invalid');
          if (char === ',') {
            afterComma = true;
            continue;
          }
          inNotes = false;
          depth--;
          shell += ']';
          previous = ']';
          continue;
        }
        if (inNotes) {
          value += char;
          if (value.length > 5000000) throw problem('tooLarge');
          if (!/[ \t\r\n]/.test(char)) afterComma = false;
        } else {
          shell += char;
          if (shell.length > 5000000) throw problem('invalid');
        }
        if (quoted) {
          if (keyQuoted) keyToken += char;
          if (escaped) escaped = false;
          else if (char === '\\') escaped = true;
          else if (char === '"') {
            quoted = false;
            if (keyQuoted) {
              key = parse(keyToken);
              keyQuoted = false;
            }
          }
          continue;
        }
        if (char === '"') {
          quoted = true;
          if (!inNotes && depth === 1 && (previous === '{' || previous === ',')) {
            keyQuoted = true;
            keyToken = '"';
          }
        } else if (char === '{' || char === '[') {
          if (char === '[' && depth === 1 && key === 'notes' && previous === ':') {
            if (found) throw problem('invalid');
            found = inNotes = true;
            afterComma = false;
            key = '';
          }
          depth++;
        } else if (char === '}' || char === ']') depth--;
        if (!/[ \t\r\n]/.test(char)) previous = char;
      }
    }
    check();
    const backup = parse(shell);
    if (
      inNotes ||
      !found ||
      !backup ||
      Array.isArray(backup) ||
      backup.schema !== 1 ||
      !Array.isArray(backup.notes) ||
      backup.notes.length !== 0
    )
      throw problem('invalid');
    return count;
  }

  // Account state stays inside each panel; the device store remains independently opt-in.
  const accountCenters = [];
  let accountPanel = null;

  const centers = [];
  document.querySelectorAll('[data-pn-records]').forEach((view) => {
    let generation = 0,
      cursor = null,
      loaded = false,
      ids = [],
      pending = false;
    const controllers = new Set();
    const status = node('p');
    status.setAttribute('role', 'status');
    const results = node('div', undefined, 'pn-reading-records');
    const query = node('input');
    query.type = 'search';
    query.autocomplete = 'off';
    query.maxLength = 100;
    const qLabel = node('label', t.q);
    qLabel.append(query);
    const kind = node('select');
    kind.setAttribute('aria-label', t.all);
    for (const value of ['all', 'public', 'author_only', 'needs_review']) {
      const option = node('option', t[value]);
      option.value = value;
      kind.append(option);
    }
    const controls = node('form', undefined, 'pn-reading-filters');
    const submit = node('button', t.search);
    submit.type = 'submit';
    controls.append(qLabel, kind, submit);
    const intro = node('p', t.privateIntro, 'pn-reading-hint');
    const loadButton = button(t.load, () => load());
    const more = button(t.more, () => load(true));
    more.hidden = true;
    function clearPrivate(message = '') {
      generation++;
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
      results.replaceChildren();
      view.querySelector('[data-pn-import-failures]')?.replaceChildren();
      more.hidden = true;
      cursor = null;
      loaded = false;
      pending = false;
      ids = [];
      status.textContent = message;
      intro.hidden = false;
      loadButton.textContent = t.load;
      loadButton.disabled = false;
    }
    async function api(path, method = 'GET', body) {
      const turn = generation,
        controller = new AbortController();
      controllers.add(controller);
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const [route, query = ''] = path.split('?');
        let url = new URL(cfg.api, location.href);
        if (url.searchParams.has('rest_route'))
          url.searchParams.set('rest_route', url.searchParams.get('rest_route') + route);
        else url = new URL(route, url);
        new URLSearchParams(query).forEach((value, name) => url.searchParams.set(name, value));
        const response = await fetch(safeUrl(url.href), {
          method,
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
          headers: { 'X-WP-Nonce': cfg.nonce, 'Content-Type': 'application/json' },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        const data = await response.json();
        if (turn !== generation) throw Object.assign(Error(), { stale: true });
        if (response.status === 401 || data?.code === 'rest_cookie_invalid_nonce') {
          document.dispatchEvent(new Event('pagenest-pc-auth-change'));
          centers.forEach((center) => center.clear(t.error));
          accountCenters.forEach((center) => center.clear(cfg.accountText.loginRequired));
          throw Object.assign(Error(), { stale: true });
        }
        if (response.status === 403 || data?.code === 'comments_disabled') {
          centers.forEach((center) => center.clear(t.error));
          throw Object.assign(Error(), { stale: true });
        }
        if (!response.ok)
          throw Object.assign(Error(response.status === 409 ? t.conflict : t.error), {
            conflict: response.status === 409,
          });
        return data;
      } catch (error) {
        if (turn !== generation) error.stale = true;
        throw error;
      } finally {
        clearTimeout(timeout);
        controllers.delete(controller);
      }
    }
    function card(item) {
      const article = node('article', undefined, 'pn-reading-record');
      const feedback = () => {
        const message = node('p');
        message.setAttribute('role', 'status');
        message.hidden = true;
        return message;
      };
      async function act(box, control, focusTarget, message, task, focusScope = box) {
        const current = () => box.isConnected && article.isConnected;
        let moved = !focusScope.contains(document.activeElement);
        const trackFocus = (event) => {
          if (!focusScope.contains(event.target)) moved = true;
        };
        document.addEventListener('focusin', trackFocus);
        document.addEventListener('pointerdown', trackFocus);
        message.hidden = true;
        message.textContent = '';
        control.disabled = true;
        try {
          await task(current);
        } catch (error) {
          if (!error.stale && current()) {
            message.textContent = error.message || t.error;
            message.hidden = false;
            if (!moved) {
              control.disabled = false;
              focusTarget.focus({ preventScroll: true });
              message.scrollIntoView({ block: 'nearest' });
            }
          }
        } finally {
          control.disabled = false;
          document.removeEventListener('focusin', trackFocus);
          document.removeEventListener('pointerdown', trackFocus);
        }
      }
      const title = node('a', item.post_title);
      title.href = safeUrl(item.location_url);
      article.append(title, node('p', item.visibility === 'public' ? t.public : t.author_only));
      const quote = node('blockquote', item.quote);
      article.append(quote);
      if (item.association === 'needs_review')
        article.append(node('p', t.reviewHelp, 'pn-reading-warning'));
      const text = node('p', item.text, 'pn-reading-note-text');
      article.append(text);
      const actions = node('div', undefined, 'pn-reading-actions');
      const deleteMessage = feedback();
      actions.append(
        button(t.edit, (event) => {
          if (article.querySelector('textarea')) return;
          const opener = event.currentTarget;
          const editor = node('textarea');
          editor.value = item.text;
          editor.maxLength = 10000;
          editor.setAttribute('aria-label', t.edit);
          const editBox = node('div');
          const message = feedback();
          const save = button(t.save, () =>
            act(editBox, save, editor, message, async (current) => {
              await api(`notes/${item.id}`, 'PATCH', { text: editor.value, version: item.version });
              if (current()) await load();
            }),
          );
          editBox.append(
            editor,
            save,
            button(t.cancel, () => {
              editBox.remove();
              opener.focus({ preventScroll: true });
            }),
            message,
          );
          article.append(editBox);
          editor.focus();
        }),
        button(t.delete, (event) => {
          if (!confirm(t.confirmDelete)) return;
          const remove = event.currentTarget;
          return act(
            article,
            remove,
            remove,
            deleteMessage,
            async (current) => {
              await api(`notes/${item.id}`, 'DELETE', { version: item.version });
              if (current()) await load();
            },
            remove,
          );
        }),
        button(t.relink, (event) => {
          if (article.querySelector('[data-pn-relink]')) return;
          const opener = event.currentTarget;
          const box = node('div');
          box.dataset.pnRelink = '';
          article.append(box);
          const select = node('select');
          select.setAttribute('aria-label', t.choose);
          const placeholder = node('option', t.choose);
          placeholder.value = '';
          select.append(placeholder);
          const preview = node('blockquote');
          const paragraphs = new Map();
          select.addEventListener('change', () => {
            preview.textContent = paragraphs.get(select.value) || '';
          });
          let blockCursor = 0;
          const message = feedback();
          const loadBlocks = button(t.more, () =>
            act(box, loadBlocks, select, message, async (current) => {
              const page = await api(`blocks?post=${item.post_id}&cursor=${blockCursor}`);
              if (!current()) return;
              for (const block of page.items) {
                paragraphs.set(block.id, block.text);
                const option = node('option', block.text);
                option.value = block.id;
                select.append(option);
              }
              blockCursor = page.next_cursor;
              loadBlocks.hidden = blockCursor === null;
            }),
          );
          const replace = button(t.replace, () => {
            if (!select.value) return;
            return act(box, replace, select, message, async (current) => {
              await api(`notes/${item.id}`, 'PATCH', {
                block_id: select.value,
                version: item.version,
              });
              if (current()) await load();
            });
          });
          box.append(
            select,
            preview,
            loadBlocks,
            replace,
            button(t.cancel, () => {
              box.remove();
              opener.focus({ preventScroll: true });
            }),
            message,
          );
          loadBlocks.click();
        }),
      );
      article.append(actions, deleteMessage);
      return article;
    }
    async function load(append = false) {
      if (pending) return;
      if (!append) clearPrivate();
      const turn = generation;
      pending = true;
      loadButton.disabled = true;
      status.textContent = t.loading;
      try {
        const page = await api(
          `my-records?q=${encodeURIComponent(query.value)}&kind=${encodeURIComponent(kind.value)}${append && cursor ? `&cursor=${cursor}` : ''}`,
        );
        if (turn !== generation) return;
        if (!append) results.replaceChildren();
        page.items.forEach((item) => {
          results.append(card(item));
          ids.push(item.id);
        });
        cursor = page.next_cursor;
        more.hidden = cursor === null;
        loaded = true;
        intro.hidden = true;
        loadButton.textContent = t.refresh;
        status.textContent = !results.childElementCount ? t.empty : '';
      } catch (error) {
        if (!error.stale) {
          clearPrivate(t.error);
        }
      } finally {
        if (turn === generation) {
          pending = false;
          loadButton.disabled = false;
        }
      }
    }
    controls.addEventListener('submit', (event) => {
      event.preventDefault();
      load();
    });
    view.append(node('h3', t.records));
    if (!cfg.nonce) {
      const link = node('a', t.login);
      link.href = safeUrl(cfg.login);
      view.append(link, help(t.privateHelp));
      return;
    }
    const filters = node('details', undefined, 'pn-reading-record-filters');
    filters.append(node('summary', t.filter), controls);
    view.append(intro, loadButton, filters, status, results, more);
    const backup = node('details');
    backup.append(node('summary', t.backup));
    const file = node('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.setAttribute('aria-label', t.import);
    const importFailures = node('div');
    importFailures.dataset.pnImportFailures = '';
    status.after(importFailures);
    let importing = false;
    file.addEventListener('change', async () => {
      if (importing) return;
      const selected = file.files[0],
        turn = generation;
      if (!selected) return;
      importing = true;
      file.disabled = true;
      let confirmed = 0,
        failed = 0,
        batch = [],
        bytes = 0,
        checking = true;
      const check = () => {
        if (turn !== generation || document.hidden) throw Object.assign(Error(), { stale: true });
      };
      const progress = (message) => {
        status.textContent = message
          .replace('%1$s', String(confirmed))
          .replace('%2$s', String(failed));
      };
      const flush = async () => {
        check();
        if (!batch.length) return;
        const size = batch.length;
        const data = await api('import', 'POST', { schema: 1, notes: batch });
        check();
        if (
          !Array.isArray(data) ||
          data.length !== size ||
          data.some(
            (item) =>
              !item ||
              Array.isArray(item) ||
              typeof item !== 'object' ||
              !(typeof item.error === 'string' || (Number.isInteger(item.id) && item.id > 0)),
          )
        )
          throw Error(t.error);
        confirmed += size;
        batch = [];
        bytes = 0;
        progress(t.importProgress);
        data.forEach((item, index) => {
          if (item.error) {
            failed++;
            failures.append(node('p', confirmed - size + index + 1 + ': ' + String(item.error)));
          }
        });
        progress(t.importProgress);
      };
      importFailures.replaceChildren();
      const failures = importFailures;
      try {
        status.textContent = t.importChecking;
        // First pass validates the entire file, including a malformed final record,
        // before the second pass can make the first write.
        await scanBackup(selected, () => {}, check);
        check();
        checking = false;
        await scanBackup(
          selected,
          async (note) => {
            const length = new TextEncoder().encode(JSON.stringify(note)).length;
            if (batch.length && (batch.length >= 50 || bytes + length + batch.length + 24 > 262144))
              await flush();
            batch.push(note);
            bytes += length;
          },
          check,
        );
        await flush();
        progress(t.importComplete);
      } catch (error) {
        if (!error.stale && turn === generation && !document.hidden) {
          if (checking) {
            status.textContent =
              error.backup === 'unreadable'
                ? t.importUnreadable
                : error.backup === 'tooLarge'
                  ? t.importTooLarge
                  : t.importInvalid;
          } else {
            progress(error.backup ? t.importFileInterrupted : t.importInterrupted);
          }
        }
      } finally {
        batch = [];
        if (turn !== generation) failures.replaceChildren();
        file.value = '';
        file.disabled = false;
        importing = false;
      }
    });
    backup.append(
      node('p', t.importHelp),
      file,
      button(t.export, async () => {
        const turn = generation;
        try {
          const data = await api('export');
          if (turn !== generation) return;
          const url = URL.createObjectURL(
            new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
          );
          const link = node('a');
          link.href = url;
          link.download = 'reading-records.json';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
          if (!error.stale) status.textContent = t.error;
        }
      }),
    );
    view.append(backup, help(t.privateHelp));
    const validate = async () => {
      if (!loaded || !ids.length || document.hidden) return;
      try {
        for (let index = 0; index < ids.length; index += 200) {
          const data = await api('my-records/validate', 'POST', {
            ids: ids.slice(index, index + 200),
          });
          if (!data.valid) {
            centers.forEach((center) => center.clear(t.error));
            break;
          }
        }
      } catch (error) {
        if (!error.stale) clearPrivate(t.error);
      }
    };
    centers.push({
      view,
      clear: (message = '') => {
        clearPrivate(message);
        query.value = '';
        kind.value = 'all';
        file.value = '';
        backup.open = false;
        filters.open = false;
      },
      validate,
    });
  });

  const accountViewOpen = () =>
    [...document.querySelectorAll('.pn-reading')].some(
      (panel) =>
        panel.dataset.pnView === 'account' &&
        panel.getClientRects().length &&
        (!panel.closest('dialog') || panel.closest('dialog').open),
    );
  function createReadingSync() {
    const config = cfg.sync;
    if (!config?.actor || !cfg.nonce) return null;
    const text = config.text;
    const names = ['automatic', 'preferences'];
    const allowed = {
      size: ['default', '18', '20', '22'],
      width: ['default', 'compact', 'wide'],
      palette: ['default', 'paper', 'dark'],
    };
    const storageKey = (name) => 'pagenest.reading.' + name + '.v1';
    let state = null,
      generation = 0,
      serial = Promise.resolve(),
      busy = false,
      authLost = false;
    let timer,
      delta = null,
      patch = {},
      sentPatch = {},
      working = false,
      workingKind = null,
      themeReady = false,
      applying = '',
      consentingPreferences = false;
    let suspended = document.hidden,
      panelOpen = false;
    const controllers = new Set(),
      views = [],
      markers = {},
      messages = { automatic: '', preferences: '' };
    function readMarker(name) {
      try {
        const value = JSON.parse(localStorage.getItem(storageKey(name)) || 'null');
        if (
          value &&
          value.version === 1 &&
          value.actor === config.actor &&
          /^[a-f0-9]{32}$/.test(value.epoch)
        )
          return value;
      } catch {
        messages[name] = text.storage;
      }
      return null;
    }
    names.forEach((name) => {
      markers[name] = readMarker(name);
    });
    const live = (name) =>
      !suspended &&
      !authLost &&
      state?.available &&
      state[name]?.enabled &&
      markers[name]?.actor === config.actor &&
      markers[name]?.epoch === state[name]?.epoch;
    function serialize(task) {
      const result = serial.then(task, task);
      serial = result.catch(() => {});
      return result;
    }
    function restoreLocal() {
      applying = 'local-' + generation;
      document.dispatchEvent(
        new CustomEvent('pagenest-reader-preferences-apply', {
          detail: {
            version: 1,
            source: 'local',
            changed: [],
            preferences: {},
            requestId: applying,
          },
        }),
      );
    }
    function applyPreferences() {
      if (!live('preferences')) {
        restoreLocal();
        return;
      }
      if (!themeReady) {
        messages.preferences = text.noTheme;
        render();
        return;
      }
      const values = { ...state.preferences.values, ...sentPatch, ...patch };
      applying = 'remote-' + generation + '-' + state.preferences.revision;
      document.dispatchEvent(
        new CustomEvent('pagenest-reader-preferences-apply', {
          detail: {
            version: 1,
            source: 'remote',
            preferences: { ...values },
            changed: Object.keys(values),
            requestId: applying,
          },
        }),
      );
    }
    function forget(name, message = '') {
      const previous = markers[name];
      markers[name] = null;
      messages[name] = message;
      try {
        const current = JSON.parse(localStorage.getItem(storageKey(name)) || 'null');
        // A stale tab may pause itself, but cannot erase a newer explicit device binding.
        if (previous && current?.actor === previous.actor && current?.epoch === previous.epoch)
          localStorage.removeItem(storageKey(name));
      } catch {
        messages[name] = message || text.storage;
      }
      if (name === 'automatic') delta = null;
      else {
        patch = {};
        sentPatch = {};
        restoreLocal();
      }
    }
    function bind(name) {
      const value = { version: 1, actor: config.actor, epoch: state[name].epoch };
      try {
        localStorage.setItem(storageKey(name), JSON.stringify(value));
        markers[name] = value;
        return true;
      } catch {
        forget(name, text.savedStorage);
        return false;
      }
    }
    async function request(path = '', body) {
      const turn = generation;
      return serialize(async () => {
        if (turn !== generation || suspended || authLost)
          throw Object.assign(Error(), { stale: true });
        if (path === 'automatic/progress' || path === 'preferences/update') {
          const name = path.startsWith('automatic') ? 'automatic' : 'preferences';
          if (name === 'automatic') {
            readDevice();
            if (!storageOK || !device.enabled) throw Error(text.localRequired);
          }
          const currentMarker = readMarker(name);
          if (!currentMarker || currentMarker.epoch !== state?.[name]?.epoch)
            throw Error(messages[name] === text.storage ? text.storage : text.reconfirm);
        }
        const controller = new AbortController();
        controllers.add(controller);
        const timeout = setTimeout(() => controller.abort(), 15000);
        try {
          let url = new URL(cfg.accountApi, location.href);
          const suffix = path || 'sync';
          if (url.searchParams.has('rest_route'))
            url.searchParams.set('rest_route', url.searchParams.get('rest_route') + '/' + suffix);
          else url.pathname = url.pathname.replace(/\/$/, '') + '/' + suffix;
          const response = await fetch(safeUrl(url.href), {
            method: body === undefined ? 'GET' : 'POST',
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
            headers: { 'X-WP-Nonce': cfg.nonce, 'Content-Type': 'application/json' },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          });
          const data = await response.json();
          if (turn !== generation || suspended || authLost)
            throw Object.assign(Error(), { stale: true });
          if (response.status === 401 || data?.code === 'rest_cookie_invalid_nonce') {
            document.dispatchEvent(new Event('pagenest-pc-auth-change'));
            throw Object.assign(Error(), { stale: true });
          }
          if (!response.ok)
            throw Object.assign(Error(response.status === 409 ? text.conflict : text.failed), {
              status: response.status,
            });
          return data;
        } catch (error) {
          if (turn !== generation) error.stale = true;
          throw error;
        } finally {
          clearTimeout(timeout);
          controllers.delete(controller);
        }
      });
    }
    function validateMarkers() {
      names.forEach((name) => {
        if (
          markers[name] &&
          (!state.available || !state[name].enabled || markers[name].epoch !== state[name].epoch)
        )
          forget(name, text.reconfirm);
      });
    }
    async function load(explicit = false) {
      if (busy || authLost || suspended || (!explicit && !names.some((name) => markers[name])))
        return;
      const turn = generation;
      busy = true;
      render();
      try {
        const value = await request();
        if (turn !== generation) return;
        state = value;
        validateMarkers();
        applyPreferences();
        panelOpen = accountViewOpen();
        recordCurrent();
      } catch (error) {
        if (!error.stale) names.forEach((name) => forget(name, error.message));
      } finally {
        if (turn === generation) {
          busy = false;
          render();
          if (delta || Object.keys(patch).length) schedule();
        }
      }
    }
    function fail(name, error) {
      if (!error.stale) {
        forget(name, error.message || text.failed);
        render();
      }
    }
    async function choose(name, enabled) {
      if (
        !state ||
        busy ||
        suspended ||
        authLost ||
        (name === 'preferences' && workingKind === 'preferences')
      ) {
        render();
        return;
      }
      if (name === 'automatic' && enabled) {
        readDevice();
        if (!storageOK || !device.enabled || !persist()) {
          messages.automatic = text.localRequired;
          render();
          return;
        }
      }
      const turn = generation;
      const opener = document.activeElement;
      const focusName = opener?.dataset.pnSyncFocus;
      let focusMoved = false;
      const moved = (event) => {
        if (
          (event.type === 'pointerdown' || event.target !== document.body) &&
          event.target !== opener
        )
          focusMoved = true;
      };
      document.addEventListener('focusin', moved);
      document.addEventListener('pointerdown', moved);
      busy = true;
      consentingPreferences = name === 'preferences' && enabled;
      // Stop before revocation starts. A lost response cannot resume this device.
      if (!enabled) forget(name);
      render();
      try {
        const body =
          name === 'automatic'
            ? enabled
              ? { enabled, epoch: state.automatic.epoch }
              : { epoch: state.automatic.epoch }
            : { revision: state.preferences.revision };
        const value = await request(name + (enabled ? '/consent' : '/withdraw'), body);
        if (turn !== generation) return;
        state.available = value.available !== false;
        delete value.available;
        state[name] = value;
        if (!state.available) {
          names.forEach((kind) => forget(kind, text.savedPaused));
          return;
        }
        messages[name] = enabled
          ? text.enabled
          : name === 'preferences'
            ? text.withdrawnPreferences
            : text.stoppedAutomatic;
        if (enabled && bind(name)) {
          if (name === 'preferences') applyPreferences();
          else recordCurrent();
        }
      } catch (error) {
        fail(name, error);
      } finally {
        document.removeEventListener('focusin', moved);
        document.removeEventListener('pointerdown', moved);
        if (turn === generation) {
          busy = false;
          consentingPreferences = false;
          render();
          if (focusName && !focusMoved && document.activeElement === document.body)
            views
              .flatMap((view) => [...view.querySelectorAll('[data-pn-sync-focus]')])
              .find(
                (control) =>
                  control.dataset.pnSyncFocus === focusName && control.getClientRects().length,
              )
              ?.focus({ preventScroll: true });
          if (Object.keys(patch).length) schedule();
        }
      }
    }
    function recordCurrent() {
      if (!cfg.current || !live('automatic') || panelOpen) return;
      readDevice();
      if (!storageOK || !device.enabled) {
        forget('automatic', text.localRequired);
        render();
        return;
      }
      const current = device.items.find((item) => item.id === cfg.current.id);
      if (!current) return;
      delta = { id: current.id, later: current.later, anchor: current.anchor };
      schedule();
    }
    function schedule() {
      if (suspended || authLost) return;
      clearTimeout(timer);
      timer = setTimeout(flush, 800);
    }
    async function flush() {
      if (working || busy || suspended || authLost) return;
      const turn = generation;
      const kind =
        live('preferences') && Object.keys(patch).length
          ? 'preferences'
          : live('automatic') && !panelOpen && delta
            ? 'automatic'
            : null;
      if (!kind) return;
      working = true;
      workingKind = kind;
      render();
      const value = kind === 'preferences' ? patch : delta;
      if (kind === 'preferences') {
        sentPatch = value;
        patch = {};
      } else delta = null;
      try {
        const body =
          kind === 'preferences'
            ? {
                revision: state.preferences.revision,
                epoch: state.preferences.epoch,
                values: value,
              }
            : { epoch: state.automatic.epoch, item: value };
        const data = await request(kind + (kind === 'preferences' ? '/update' : '/progress'), body);
        if (turn !== generation) return;
        state.available = data.available !== false;
        delete data.available;
        if (!state.available) {
          names.forEach((name) => forget(name, text.savedPaused));
          render();
          return;
        }
        if (kind === 'preferences') {
          state.preferences = data;
          sentPatch = {};
        } else accountCenters.forEach((center) => center.clear());
        messages[kind] = text.saved;
        render();
      } catch (error) {
        fail(kind, error);
      } finally {
        if (turn === generation) {
          working = false;
          workingKind = null;
          render();
          if (delta || Object.keys(patch).length) schedule();
        }
      }
    }
    function render() {
      views.forEach((view) => {
        const focused = view.contains(document.activeElement)
          ? document.activeElement?.dataset.pnSyncFocus
          : null;
        const open = view.querySelector('details')?.open;
        view.replaceChildren();
        const settings = node('details', undefined, 'pn-reading-management');
        settings.open = Boolean(open);
        settings.append(node('summary', text.title));
        const refresh = button(text.load, () => load(true));
        refresh.dataset.pnSyncFocus = 'load';
        refresh.disabled = busy || authLost;
        settings.append(refresh);
        if (state)
          names.forEach((name) => {
            const box = node('div');
            const label = node('label', undefined, 'pn-reading-consent');
            const input = node('input');
            input.type = 'checkbox';
            input.dataset.pnSyncFocus = name;
            input.dataset.pnSyncConsent = name;
            input.checked = Boolean(live(name));
            input.disabled =
              busy ||
              authLost ||
              (name === 'preferences' && workingKind === 'preferences') ||
              !state.available ||
              (name === 'automatic' && !state.readingEnabled);
            label.append(input, document.createTextNode(' ' + text[name]));
            input.addEventListener('change', () => choose(name, input.checked));
            const feedback = node(
              'p',
              (name === 'preferences' && workingKind === 'preferences' ? text.saving : '') ||
                messages[name] ||
                (!state.available
                  ? text.paused
                  : name === 'automatic' && !state.readingEnabled
                    ? text.accountFirst
                    : state[name].enabled && !live(name)
                      ? text.reconfirm
                      : ''),
              'pn-reading-hint',
            );
            feedback.dataset.pnSyncStatus = name;
            feedback.setAttribute('role', 'status');
            box.append(label, feedback);
            if (state[name].enabled) {
              const withdraw = button(
                name === 'preferences' ? text.withdrawPreferences : text.stopAutomatic,
                () => choose(name, false),
              );
              withdraw.disabled =
                busy || authLost || (name === 'preferences' && workingKind === 'preferences');
              withdraw.dataset.pnSyncWithdraw = name;
              withdraw.dataset.pnSyncFocus = 'withdraw-' + name;
              box.append(withdraw);
            }
            settings.append(box);
          });
        settings.append(node('p', text.help, 'pn-reading-hint'));
        view.append(settings);
        if (focused && document.activeElement === document.body)
          view.querySelector(`[data-pn-sync-focus="${focused}"]`)?.focus({ preventScroll: true });
      });
    }
    function suspend(authentication = false) {
      generation++;
      suspended = true;
      clearTimeout(timer);
      delta = null;
      patch = {};
      sentPatch = {};
      consentingPreferences = false;
      busy = false;
      working = false;
      workingKind = null;
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
      state = null;
      restoreLocal();
      if (authentication) {
        authLost = true;
        names.forEach((name) => forget(name, text.login));
      }
      render();
    }
    document.addEventListener('pagenest-reader-preferences-ready', (event) => {
      if (event.detail?.version !== 1) return;
      themeReady = true;
      if (live('preferences')) applyPreferences();
    });
    document.addEventListener('pagenest-reader-preferences-applied', (event) => {
      if (event.detail?.version !== 1 || event.detail.requestId !== applying) return;
      if (event.detail.source === 'remote' && live('preferences')) {
        messages.preferences = text.applied;
        render();
      }
    });
    document.addEventListener('pagenest-reader-preferences-change', (event) => {
      const value = event.detail;
      if (
        (!live('preferences') && !consentingPreferences && !markers.preferences) ||
        suspended ||
        authLost ||
        !themeReady ||
        value?.version !== 1 ||
        value.source !== 'user' ||
        !Array.isArray(value.changed) ||
        !value.changed.length ||
        value.changed.length > 3 ||
        new Set(value.changed).size !== value.changed.length ||
        !value.preferences ||
        value.changed.some(
          (name) => !Object.hasOwn(allowed, name) || !allowed[name].includes(value.preferences[name]),
        )
      )
        return;
      value.changed.forEach((name) => {
        patch[name] = value.preferences[name];
      });
      schedule();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
      else if (!authLost) {
        suspended = false;
        load();
      }
    });
    addEventListener('pagehide', () => suspend());
    addEventListener('pageshow', (event) => {
      if (event.persisted && !authLost) {
        suspended = false;
        load();
      }
    });
    document.addEventListener('pagenest-pc-auth-change', () => suspend(true));
    addEventListener('storage', (event) => {
      if (!names.some((name) => event.key === storageKey(name)) && event.key !== null) return;
      names.forEach((name) => {
        const current = readMarker(name);
        if (!current || current.epoch !== markers[name]?.epoch) forget(name, text.reconfirm);
      });
      render();
    });
    document.dispatchEvent(
      new CustomEvent('pagenest-reader-preferences-request', {
        detail: { version: 1, requestId: 'reading-sync' },
      }),
    );
    load();
    return {
      attach(view) {
        views.push(view);
        render();
      },
      serialize,
      record: recordCurrent,
      refreshPanel() {
        panelOpen = accountViewOpen();
        if (panelOpen) delta = null;
      },
      beforeManual(action) {
        if (['remove', 'clear', 'withdraw'].includes(action)) {
          forget('automatic', text.reconfirm);
          render();
        }
      },
      afterManual(action) {
        if (state && ['consent', 'remove', 'clear', 'withdraw'].includes(action)) load(true);
      },
    };
  }
  sync = createReadingSync();

  accountPanel = function (view) {
    const a = cfg.accountText;
    let state = null,
      generation = 0,
      pending = false;
    const controllers = new Set();
    const content = node('div');
    const status = node('p', '', 'pn-reading-hint');
    status.setAttribute('role', 'status');
    const loadButton = button(a.load, () => load());
    loadButton.dataset.pnAccountLoad = '';
    const intro = node('p', a.intro, 'pn-reading-hint');
    view.append(node('h3', a.title), intro);
    if (!cfg.nonce) {
      const login = node('a', t.login);
      login.href = safeUrl(cfg.login);
      view.append(login);
      return { view, clear() {} };
    }
    view.append(loadButton, status, content);
    if (sync) {
      const settings = node('div');
      settings.dataset.pnSyncSettings = '';
      view.append(settings);
      sync.attach(settings);
    }
    function clear(message = '') {
      generation++;
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
      state = null;
      pending = false;
      content.replaceChildren();
      status.textContent = message;
      loadButton.disabled = false;
      loadButton.textContent = a.load;
      intro.hidden = false;
    }
    async function api(action = '', body) {
      const turn = generation,
        controller = new AbortController();
      controllers.add(controller);
      try {
        let url = new URL(cfg.accountApi, location.href);
        if (action) {
          if (url.searchParams.has('rest_route'))
            url.searchParams.set('rest_route', url.searchParams.get('rest_route') + '/' + action);
          else url.pathname = url.pathname.replace(/\/$/, '') + '/' + action;
        }
        const send = async () => {
          if (turn !== generation || controller.signal.aborted)
            throw Object.assign(Error(), { stale: true });
          const timeout = setTimeout(() => controller.abort(), 15000);
          try {
            const response = await fetch(safeUrl(url.href), {
              method: body === undefined ? 'GET' : 'POST',
              credentials: 'same-origin',
              cache: 'no-store',
              signal: controller.signal,
              headers: { 'X-WP-Nonce': cfg.nonce, 'Content-Type': 'application/json' },
              ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            });
            const data = await response.json();
            return { response, data };
          } finally {
            clearTimeout(timeout);
          }
        };
        const { response, data } = sync ? await sync.serialize(send) : await send();
        if (turn !== generation) throw Object.assign(Error(), { stale: true });
        if (response.status === 401 || data?.code === 'rest_cookie_invalid_nonce') {
          document.dispatchEvent(new Event('pagenest-pc-auth-change'));
          accountCenters.forEach((center) => center.clear(a.loginRequired));
          throw Object.assign(Error(), { stale: true });
        }
        if (response.status === 403) {
          accountCenters.forEach((center) =>
            center.clear(
              data?.code === 'account_reading_consent' ? a.needConsent : a.featureUnavailable,
            ),
          );
          throw Object.assign(Error(), { stale: true });
        }
        if (!response.ok)
          throw Object.assign(
            Error(
              response.status === 409
                ? a.conflict
                : data?.code === 'account_reading_readback'
                  ? a.savedReadback
                  : a.error,
            ),
            { conflict: response.status === 409 },
          );
        return data;
      } catch (error) {
        if (turn !== generation) error.stale = true;
        throw error;
      } finally {
        controllers.delete(controller);
      }
    }
    function render() {
      const managementOpen = content.querySelector('[data-pn-account-manage]')?.open;
      const helpOpen = content.querySelector('.pn-reading-help')?.open;
      content.replaceChildren();
      if (!state) return;
      intro.hidden = true;
      if (state.available === false) {
        content.append(node('p', a.paused, 'pn-reading-hint'));
        if (state.enabled) {
          const withdraw = button(a.withdraw, () => {
            if (confirm(a.confirmWithdraw)) mutate('withdraw');
          });
          withdraw.dataset.pnAccountWithdraw = '';
          content.append(withdraw);
        }
        return;
      }
      if (!state.enabled) {
        const label = node('label', undefined, 'pn-reading-consent');
        const consent = node('input');
        consent.type = 'checkbox';
        consent.dataset.pnAccountConsent = '';
        label.append(consent, document.createTextNode(' ' + a.consent));
        const enable = button(a.enable, () => {
          if (consent.checked) mutate('consent', { enabled: true });
        });
        enable.dataset.pnAccountEnable = '';
        enable.disabled = true;
        consent.addEventListener('change', () => {
          enable.disabled = !consent.checked;
        });
        content.append(node('p', a.off), label, enable);
        return;
      }
      const merge = button(a.merge, () => {
        readDevice();
        if (!storageOK || !device.enabled || !persist()) {
          status.textContent = a.localRequired;
          return;
        }
        const snapshot = { state: JSON.stringify(device), generation: deviceGeneration };
        mutate(
          'merge',
          { items: device.items.map((item) => ({ ...item, time: Math.trunc(item.time) })) },
          snapshot,
        );
      });
      merge.dataset.pnAccountMerge = '';
      const mergeHelp = help(a.mergeHelp);
      mergeHelp.open = Boolean(helpOpen);
      content.append(merge, node('p', a.mergeSummary, 'pn-reading-hint'), mergeHelp);
      const list = node('ul', undefined, 'pn-reading-device-items');
      const management = node('details', undefined, 'pn-reading-management');
      management.dataset.pnAccountManage = '';
      management.open = Boolean(managementOpen);
      management.append(node('summary', a.manage), node('p', a.deleteHelp));
      state.items.forEach((item) => {
        const li = node('li'),
          body = node('div', undefined, 'pn-reading-item-body'),
          link = node('a', item.title);
        link.href = safeUrl(item.url + (item.anchor ? '#' + encodeURIComponent(item.anchor) : ''));
        const date = node(
          'time',
          new Intl.DateTimeFormat(document.documentElement.lang || undefined, {
            month: 'short',
            day: 'numeric',
          }).format(item.time),
        );
        date.dateTime = new Date(item.time).toISOString();
        body.append(link, date);
        if (item.later) body.append(node('span', t.later, 'pn-reading-kicker'));
        li.append(body);
        list.append(li);
        const remove = button(a.remove + ': ' + item.title, () => {
          if (confirm(a.confirmRemove)) mutate('remove', { id: item.id });
        });
        remove.dataset.pnAccountRemove = String(item.id);
        management.append(remove);
      });
      const clearButton = button(a.clear, () => {
        if (confirm(a.confirmClear)) mutate('clear');
      });
      clearButton.dataset.pnAccountClear = '';
      const withdraw = button(a.withdraw, () => {
        if (confirm(a.confirmWithdraw)) mutate('withdraw');
      });
      withdraw.dataset.pnAccountWithdraw = '';
      management.append(clearButton, withdraw);
      content.append(state.items.length ? list : node('p', t.empty, 'pn-reading-empty'), management);
    }
    async function load() {
      if (pending) return;
      clear();
      const turn = generation;
      pending = true;
      loadButton.disabled = true;
      status.textContent = t.loading;
      try {
        const data = await api();
        if (turn !== generation) return;
        state = data;
        render();
        loadButton.textContent = a.refresh;
        status.textContent = '';
      } catch (error) {
        if (!error.stale) clear(a.error);
      } finally {
        if (turn === generation) {
          pending = false;
          loadButton.disabled = false;
        }
      }
    }
    async function mutate(action, input = {}, deviceSnapshot = null) {
      if (pending || !state) return;
      const turn = generation;
      sync?.beforeManual(action);
      const manageAction = action === 'remove' || action === 'clear';
      const removedIndex =
        action === 'remove' ? state.items.findIndex((item) => item.id === input.id) : -1;
      const neighborIds =
        removedIndex < 0
          ? []
          : [
              ...state.items.slice(removedIndex + 1).map((item) => item.id),
              ...state.items
                .slice(0, removedIndex)
                .reverse()
                .map((item) => item.id),
            ];
      const focusOrigin = document.activeElement;
      const focusWasInside = view.contains(focusOrigin);
      let focusMoved = false;
      const moved = (event) => {
        if (manageAction) {
          if (
            (event.type === 'pointerdown' || event.target !== document.body) &&
            event.target !== focusOrigin
          )
            focusMoved = true;
        } else if (!view.contains(event.target)) focusMoved = true;
      };
      document.addEventListener('focusin', moved);
      document.addEventListener('pointerdown', moved);
      pending = true;
      loadButton.disabled = true;
      content.querySelectorAll('button, input').forEach((control) => {
        control.disabled = true;
      });
      status.textContent = t.loading;
      try {
        const data = await api(action, { ...input, revision: state.revision });
        if (turn !== generation) return;
        accountCenters
          .filter((center) => center.view !== view)
          .forEach((center) => center.clear(a.changed));
        state = data;
        sync?.afterManual(action);
        let message = action === 'merge' ? a.merged : action === 'consent' ? a.enabled : a.saved;
        if (action === 'merge') {
          if (data.available === false) message = a.serverPaused;
          else {
            readDevice();
            if (
              !storageOK ||
              !device.enabled ||
              JSON.stringify(device) !== deviceSnapshot.state ||
              deviceGeneration !== deviceSnapshot.generation
            )
              message = a.serverOnly;
            else {
              device.items = data.items.map(({ id, time, later, anchor }) => ({
                id,
                time,
                later,
                anchor,
              }));
              message = persist() ? a.merged : a.serverOnly;
              renderDevice();
            }
          }
        }
        const redrawFocus =
          manageAction && content.contains(document.activeElement) ? document.activeElement : null;
        const redrawHref = redrawFocus?.matches('a[href]') ? redrawFocus.href : null;
        const redrawSummary = redrawFocus?.matches('summary')
          ? redrawFocus.closest('[data-pn-account-manage]')
            ? '[data-pn-account-manage] > summary'
            : redrawFocus.closest('.pn-reading-help')
              ? '.pn-reading-help > summary'
              : null
          : null;
        render();
        if (redrawFocus && !redrawFocus.isConnected && document.activeElement === document.body) {
          const replacement = redrawHref
            ? [...content.querySelectorAll('a[href]')].find((link) => link.href === redrawHref)
            : redrawSummary
              ? content.querySelector(redrawSummary)
              : null;
          replacement?.focus({ preventScroll: true });
        }
        status.textContent = message;
        loadButton.textContent = a.refresh;
        loadButton.disabled = false;
        if (focusWasInside && !focusMoved) {
          let focusTarget = loadButton;
          const management = content.querySelector('[data-pn-account-manage]');
          if (manageAction && management?.open) {
            focusTarget =
              action === 'clear'
                ? management.querySelector('[data-pn-account-withdraw]')
                : neighborIds
                    .map((id) => management.querySelector(`[data-pn-account-remove="${id}"]`))
                    .find(Boolean) || management.querySelector('[data-pn-account-clear]');
          }
          (focusTarget || loadButton).focus({ preventScroll: true });
        }
      } catch (error) {
        if (!error.stale) {
          clear(error.message || a.error);
          if (focusWasInside && !focusMoved) loadButton.focus({ preventScroll: true });
        }
      } finally {
        document.removeEventListener('focusin', moved);
        document.removeEventListener('pointerdown', moved);
        if (turn === generation) {
          pending = false;
          loadButton.disabled = false;
        }
      }
    }
    return { view, clear };
  };

  let disconnectDeviceSearch;
  document.querySelectorAll('.pn-reading').forEach((root, index) => {
    const deviceView = root.querySelector('[data-pn-device]'),
      records = root.querySelector('[data-pn-records]');
    if (!deviceView || !records) return;
    root.querySelector(':scope > hr')?.remove();
    const tabs = node('div', undefined, 'pn-reading-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', t.reading);
    const account = cfg.accountApi && accountPanel ? node('div') : null;
    if (account) {
      account.dataset.pnAccount = '';
      root.append(account);
      accountCenters.push(accountPanel(account));
    }
    const entries = [
      ['recent', t.recent],
      ['later', t.later],
      ['records', t.notes],
      ...(account ? [['account', cfg.accountText.title]] : []),
    ];
    const select = (selected, focus = false, initial = false) => {
      if (!initial && root.dataset.pnView === selected) return;
      if (!initial) dismissLaterPicker(deviceView);
      deviceSearches.delete(deviceView);
      oldestFirst.delete(deviceView);
      forgetRemoval(deviceView);
      if (root.dataset.pnView === 'records' && selected !== 'records') {
        centers.filter((center) => root.contains(center.view)).forEach((center) => center.clear());
      }
      if (root.dataset.pnView === 'account' && selected !== 'account')
        accountCenters
          .filter((center) => root.contains(center.view))
          .forEach((center) => center.clear());
      root.dataset.pnView = selected;
      deviceView.hidden = ['records', 'account'].includes(selected);
      if (deviceView.hidden) {
        if (deviceView.closest('.pn-reading-dialog')) disconnectDeviceSearch?.();
        deviceView.querySelector('[data-pn-device-list]')?.replaceChildren();
      }
      if (account) account.hidden = selected !== 'account';
      records.hidden = selected !== 'records';
      sync?.refreshPanel();
      [...tabs.children].forEach((tab) => {
        const active = tab.dataset.pnTab === selected;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active) {
          (selected === 'account'
            ? account
            : selected === 'records'
              ? records
              : deviceView
          ).setAttribute('aria-labelledby', tab.id);
          if (focus) tab.focus();
        }
      });
      if (['recent', 'later'].includes(selected) && !initial) renderDevice();
    };
    for (const [value, label] of entries) {
      const tab = button(label, () => select(value));
      tab.id = `pn-reading-${index}-tab-${value}`;
      tab.dataset.pnTab = value;
      tab.setAttribute('role', 'tab');
      const panel = value === 'account' ? account : value === 'records' ? records : deviceView;
      panel.id ||= `pn-reading-${index}-${value === 'account' ? 'account' : value === 'records' ? 'records' : 'device'}`;
      panel.setAttribute('role', 'tabpanel');
      panel.tabIndex = 0;
      tab.setAttribute('aria-controls', panel.id);
      tabs.append(tab);
    }
    tabs.addEventListener('keydown', (event) => {
      const direction = getComputedStyle(tabs).direction === 'rtl' ? -1 : 1;
      let next = entries.findIndex(([value]) => value === root.dataset.pnView);
      if (event.key === 'ArrowRight') next = (next + direction + entries.length) % entries.length;
      else if (event.key === 'ArrowLeft') next = (next - direction + entries.length) % entries.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = entries.length - 1;
      else return;
      event.preventDefault();
      select(entries[next][0], true);
    });
    root.prepend(tabs);
    select('recent', false, true);
  });
  const dialog = document.querySelector('.pn-reading-dialog');
  const readingToolbar = dialog?.querySelector('.pn-reading-dialog-toolbar');
  function connectDeviceSearch(input, list) {
    if (!dialog?.contains(input)) return;
    const back = () => {
      input.focus({ preventScroll: true });
      input.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    list.addEventListener('keydown', (event) => {
      if (event.key !== 'Home' || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey)
        return;
      event.preventDefault();
      back();
    });
    const close = readingToolbar?.querySelector('[data-pn-close-reading]');
    if (!close || !t.findDevice || typeof IntersectionObserver !== 'function') return;
    const jump = button(t.findDevice, back);
    jump.hidden = true;
    jump.className = 'pn-reading-find';
    close.before(jump);
    const observer = new IntersectionObserver(
      ([entry]) => {
        jump.hidden = entry.isIntersecting || entry.boundingClientRect.top > entry.rootBounds?.top;
      },
      // Do not force layout between removing the loading state and appending the list.
      { root: dialog, rootMargin: `-${dialog.style.scrollPaddingBlockStart || '80px'} 0px 0px` },
    );
    observer.observe(input);
    disconnectDeviceSearch = () => {
      observer.disconnect();
      jump.remove();
      disconnectDeviceSearch = undefined;
    };
  }
  renderDevice();
  const updateReadingScrollPadding = () => {
    if (readingToolbar) {
      dialog.style.scrollPaddingBlockStart = `${readingToolbar.getBoundingClientRect().height + 12}px`;
    }
  };
  if (readingToolbar && typeof ResizeObserver === 'function') {
    new ResizeObserver(updateReadingScrollPadding).observe(readingToolbar);
  }
  window.addEventListener('resize', updateReadingScrollPadding);
  dialog?.addEventListener('focusin', () => {
    requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (
        !dialog.open ||
        focused === dialog ||
        focused.closest('.pn-reading-batch') ||
        !dialog.contains(focused) ||
        readingToolbar?.contains(focused)
      )
        return;
      const bounds = dialog.getBoundingClientRect();
      const target = focused.getBoundingClientRect();
      const top = (readingToolbar?.getBoundingClientRect().bottom || bounds.top) + 12;
      const bottom = bounds.bottom - 12;
      if (target.top < top) dialog.scrollTop += target.top - top;
      else if (target.height <= bottom - top && target.bottom > bottom)
        dialog.scrollTop += target.bottom - bottom;
    });
  });
  let dialogOpener;
  document.querySelectorAll('[data-pn-open-reading]').forEach((opener) => {
    if (dialog) opener.hidden = false;
    opener.addEventListener('click', () => {
      dialogOpener = opener;
      // WebKit may leave focus in the shortcode when its header button is tapped.
      opener.focus({ preventScroll: true });
      dialog?.showModal();
      sync?.refreshPanel();
      updateReadingScrollPadding();
      renderDevice();
    });
  });
  document.querySelector('[data-pn-close-reading]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (event) => {
    const link = event.target.closest('[data-pn-device] a[href]');
    if (
      !link?.hash ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (link.target && link.target !== '_self') ||
      link.origin !== location.origin ||
      link.pathname !== location.pathname ||
      link.search !== location.search
    )
      return;
    // Let native fragment navigation move focus into the article, past the opener.
    dialogOpener = null;
    dialog.close();
  });
  dialog?.addEventListener('close', () => {
    if (dialog.open) return;
    dismissLaterPicker(dialog);
    const view = dialog.querySelector('[data-pn-device]');
    deviceSearches.delete(view);
    oldestFirst.delete(view);
    disconnectDeviceSearch?.();
    if (removal && dialog.contains(removal.view)) forgetRemoval();
    dialog.querySelector('[data-pn-device-list]')?.replaceChildren();
    sync?.refreshPanel();
    accountCenters.forEach((center) => center.clear());
    centers.forEach((center) => center.clear());
    // The queued close event can arrive after the reader resumed using the shortcode.
    const focused = document.activeElement;
    if (!dialogOpener || (!dialog.contains(focused) && focused?.closest('.pn-reading'))) return;
    const candidates = [
      dialogOpener,
      dialogOpener?.closest('details')?.querySelector('summary'),
      dialogOpener?.closest('#wp-admin-bar-my-account')?.querySelector(':scope > .ab-item'),
      document.querySelector('.pagenest-menu-toggle'),
    ];
    const target = candidates.find((element) => {
      if (
        !element?.isConnected ||
        !element.getClientRects().length ||
        getComputedStyle(element).visibility === 'hidden'
      )
        return false;
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (
          parent.matches('details:not([open])') &&
          !parent.querySelector(':scope > summary')?.contains(element)
        )
          return false;
      }
      return true;
    });
    target?.focus({ preventScroll: true });
  });
  const clear = () => {
    dismissLaterPicker();
    deviceSearches.clear();
    oldestFirst.clear();
    disconnectDeviceSearch?.();
    forgetRemoval();
    accountCenters.forEach((center) => center.clear());
    centers.forEach((center) => center.clear());
    resolving++;
    deviceViews.forEach((view) => view.replaceChildren());
  };
  addEventListener('pagehide', clear);
  document.addEventListener('pagenest-pc-auth-change', clear);
  addEventListener('pageshow', (event) => {
    if (event.persisted) {
      clear();
      renderDevice();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
    else renderDevice();
  });
  addEventListener('focus', () => centers.forEach((center) => center.validate()));
  setInterval(() => centers.forEach((center) => center.validate()), 30000);
})();
