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
      if (deviceView.hidden) deviceView.querySelector('[data-pn-device-list]')?.replaceChildren();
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
  renderDevice();
  const dialog = document.querySelector('.pn-reading-dialog');
  const readingToolbar = dialog?.querySelector('.pn-reading-dialog-toolbar');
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
    if (removal && dialog.contains(removal.view)) forgetRemoval();
    dialog.querySelector('[data-pn-device-list]')?.replaceChildren();
    sync?.refreshPanel();
    accountCenters.forEach((center) => center.clear());
    centers.forEach((center) => center.clear());
    if (!dialogOpener) return;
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
