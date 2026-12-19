(() => {
  'use strict';
  const config = window.PageNestNotifications;
  if (!config) return;
  const t = config.text;
  const authFailure = (status, code) => status === 401 || code === 'rest_cookie_invalid_nonce';
  const broadcastAuthChange = () => document.dispatchEvent(new Event('pagenest-pc-auth-change'));
  const openButtons = Array.from(document.querySelectorAll('[data-pn-open-notifications]'));
  const labels = new Map(
    openButtons.map((button) => [
      button,
      button.getAttribute('aria-label') || button.textContent.trim(),
    ]),
  );
  let countGeneration = 0,
    countController,
    countRequested = false;
  const cancelCount = () => {
    countGeneration++;
    countController?.abort();
    countController = null;
  };
  const clearCount = () => {
    cancelCount();
    openButtons.forEach((button) => {
      const badge = button.querySelector('[data-pn-notifications-badge]');
      if (badge) {
        badge.hidden = true;
        badge.textContent = '';
      }
      button.setAttribute('aria-label', labels.get(button));
    });
  };
  const displayCount = (count) => {
    clearCount();
    if (!config.countApi) return;
    if (!Number.isInteger(count) || count <= 0 || count > 100 || document.hidden) return;
    openButtons.forEach((button) => {
      const badge = button.querySelector('[data-pn-notifications-badge]');
      if (badge) {
        badge.textContent = String(count);
        badge.hidden = false;
      }
      button.setAttribute('aria-label', `${labels.get(button)} — ${t.recent} ${count}`);
    });
  };
  const loadCount = async () => {
    if (
      countRequested ||
      !config.countApi ||
      !config.nonce ||
      !openButtons.length ||
      document.hidden
    )
      return;
    countRequested = true;
    const generation = ++countGeneration;
    countController = new AbortController();
    try {
      const response = await fetch(config.countApi, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'X-WP-Nonce': config.nonce },
        signal: countController.signal,
      });
      const data = await response.json().catch((error) => {
        if (response.ok) throw error;
        return {};
      });
      if (generation !== countGeneration || document.hidden) return;
      if (!response.ok)
        throw Object.assign(new Error('count'), { status: response.status, code: data.code });
      displayCount(data.recentUnread);
    } catch (error) {
      if (generation === countGeneration && !document.hidden) {
        if (authFailure(error.status, error.code)) broadcastAuthChange();
        else clearCount();
      }
    }
  };
  const states = [];
  const itemKey = (item) => `${item.kind || 'comment_reply'}:${item.id}`;
  const invalidateOthers = (root) =>
    states.forEach((state) => {
      if (state.root !== root) state.purge();
    });
  const make = (tag, text, parent) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (parent) parent.append(element);
    return element;
  };
  const button = (text, parent, action) => {
    const element = make('button', text, parent);
    element.type = 'button';
    element.addEventListener('click', action);
    return element;
  };
  const safeURL = (value) => {
    try {
      const url = new URL(value, location.href);
      return url.origin === location.origin && ['http:', 'https:'].includes(url.protocol)
        ? url.href
        : '';
    } catch {
      return '';
    }
  };
  document.querySelectorAll('[data-pn-notifications]').forEach((root) => {
    const status = root.querySelector('[data-pn-notifications-status]');
    const result = root.querySelector('[data-pn-notifications-result]');
    const load = root.querySelector('[data-pn-notifications-load]');
    const panel = root.closest('.pn-notifications-dialog');
    const position = make('span');
    position.className = 'pn-notifications-position';
    const clearResult = () => {
      result.replaceChildren();
      position.remove();
    };
    const actions = make('div');
    actions.className = 'pn-notifications-actions';
    load.before(actions);
    actions.append(load, status);
    let generation = 0;
    let controller;
    let filter = 'all';
    let currentPage = 1;
    let settingsOpen = false;
    const rememberSettings = () => {
      const current = result.querySelector('details');
      if (current) settingsOpen = current.open;
    };
    const loginPrompt = () => {
      const login = make('a', t.login, status);
      login.href = config.login;
    };
    const purge = (preserveCount = false) => {
      if (preserveCount) cancelCount();
      else clearCount();
      generation++;
      controller?.abort();
      controller = null;
      clearResult();
      currentPage = 1;
      settingsOpen = false;
      status.replaceChildren();
      root.removeAttribute('aria-busy');
      load.disabled = false;
      load.textContent = t.load;
      if (!config.nonce) loginPrompt();
    };
    const request = async (suffix = '', body) => {
      controller?.abort();
      controller = new AbortController();
      let endpoint =
        suffix === '/read-page'
          ? config.batchApi
          : suffix === '/read'
            ? config.readApi
            : suffix === '/preference'
              ? config.preferenceApi
              : config.api;
      const url = new URL(endpoint, location.href);
      if (suffix.startsWith('?page=')) {
        url.searchParams.set('page', suffix.slice(6));
        url.searchParams.set('filter', filter);
      }
      const response = await fetch(url.href, {
        method: body ? 'POST' : 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'X-WP-Nonce': config.nonce, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw Object.assign(new Error(), { status: response.status, code: payload.code });
      }
      return response.json();
    };
    const sessionExpired = () => {
      purge();
      status.textContent = t.expired;
      loginPrompt();
    };
    const fail = (error) => {
      clearCount();
      if (authFailure(error.status, error.code)) {
        broadcastAuthChange();
        return;
      }
      if (error.status === 403) invalidateOthers(root);
      clearResult();
      status.textContent = error.status === 403 ? t.off : t.error;
    };
    const run = async (operation) => {
      clearCount();
      const token = ++generation;
      const initialFocus = document.activeElement;
      const active = () => token === generation && !document.hidden && (!panel || panel.open);
      const focus = (target) => {
        // A slow refresh must not pull focus back from Close or another panel.
        if (!active() || ![document.body, panel, initialFocus].includes(document.activeElement))
          return;
        if (target === load) load.disabled = false;
        target.focus();
      };
      root.setAttribute('aria-busy', 'true');
      load.disabled = true;
      result.querySelectorAll('button, input').forEach((element) => {
        element.disabled = true;
      });
      status.textContent = t.loading;
      try {
        await operation(active, focus);
      } catch (error) {
        if (active() && error.name !== 'AbortError') {
          fail(error);
          focus(load);
        }
      } finally {
        if (token === generation) {
          root.removeAttribute('aria-busy');
          load.disabled = false;
        }
      }
    };
    const readingTarget = (index) =>
      result.querySelectorAll('[data-notification-key] a')[index] ||
      (filter === 'unread' && result.querySelector('[data-pn-filter="unread"]')) ||
      load;
    const render = (data) => {
      rememberSettings();
      clearResult();
      currentPage = data.page;
      if (panel && (data.pages > 1 || filter === 'unread')) {
        position.textContent = filter === 'unread' ? t.unread + ' · ' : '';
        make('span', `${data.page} / ${data.pages}`, position).dir = 'ltr';
        panel.querySelector('[data-pn-close-notifications]').before(position);
      }
      load.textContent = t.refresh;
      status.textContent = `${t.recent} ${data.recentUnread}`;
      displayCount(data.recentUnread);
      const settings = make('details', '', result);
      settings.open = settingsOpen;
      settings.addEventListener('toggle', () => {
        if (settings.isConnected) settingsOpen = settings.open;
      });
      make('summary', t.settings, settings);
      make('p', t.window, result);
      const label = make('label', '', settings);
      const choice = make('input', '', label);
      choice.type = 'checkbox';
      choice.checked = data.enabled;
      label.append(document.createTextNode(t.preference));
      make('p', t.independent, settings);
      choice.addEventListener('change', () => {
        const enabled = choice.checked;
        choice.disabled = true;
        invalidateOthers(root);
        run(async (active, focus) => {
          await request('/preference', { enabled });
          if (!active()) return;
          invalidateOthers(root);
          data.enabled = enabled;
          render(data);
          focus(result.querySelector('details input'));
          status.textContent = t.saved;
        });
      });
      const controls = make('div', '', result);
      controls.className = 'pn-notifications-filters';
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', t.filter || 'Show notifications');
      [
        ['all', t.all || 'All'],
        ['unread', t.unread],
      ].forEach(([value, label]) => {
        const option = button(label, controls, () => {
          filter = value;
          fetchPage(1, value);
        });
        option.dataset.pnFilter = value;
        option.setAttribute('aria-pressed', String(filter === value));
      });
      const unread = data.items.filter((item) => !item.read);
      const markItems = (items, index) => {
        invalidateOthers(root);
        run(async (active, focus) => {
          let failure;
          try {
            if (index === undefined) await request('/read-page', { items });
            else await request('/read', items[0]);
          } catch (error) {
            if (
              error.status === 401 ||
              error.status === 403 ||
              error.code === 'rest_cookie_invalid_nonce' ||
              error.name === 'AbortError'
            )
              throw error;
            failure = error;
          }
          if (!active()) return;
          invalidateOthers(root);
          rememberSettings();
          clearResult();
          const latest = await request(`?page=${data.page}`);
          if (!active()) return;
          render(latest);
          if (failure) status.textContent = t.partial || t.error;
          // The server already clamps an exhausted page. Never re-arm a batch
          // action with a different set of IDs when the reader presses Enter again.
          const last = latest.items.length - 1;
          let next = latest.page < data.page ? last : 0;
          if (index !== undefined && latest.page === data.page) {
            const keys = latest.items.map(itemKey);
            const neighbor = data.items.slice(index).find((item) => keys.includes(itemKey(item)));
            next = neighbor ? keys.indexOf(itemKey(neighbor)) : Math.min(index, last);
          }
          focus(readingTarget(next));
        });
      };
      const batch = button(t.batch || 'Mark this page as read', controls, () =>
        markItems(unread.map((item) => ({ kind: item.kind || 'comment_reply', id: item.id }))),
      );
      batch.dataset.pnMarkPage = '';
      batch.disabled = !unread.length;
      if (!data.items.length) make('p', t.empty, result);
      const list = make('ul', '', result);
      data.items.forEach((item, index) => {
        const row = make('li', '', list);
        row.dataset.read = String(item.read);
        row.dataset.notificationId = String(item.id);
        const kind = item.kind || 'comment_reply';
        row.dataset.notificationKey = itemKey(item);
        const content = make('div', '', row);
        const link = make('a', `${item.author} — ${item.title}`, content);
        link.href = safeURL(item.url) || '#';
        const typeLabel = kind === 'paragraph_comment' ? t.paragraph : t.reply;
        const meta = make(
          'p',
          `${typeLabel ? typeLabel + ' · ' : ''}${item.read ? t.read : t.unread}`,
          content,
        );
        const time = make('time', '', meta);
        time.dateTime = item.created;
        const date = new Date(item.created);
        time.textContent = Number.isNaN(date.getTime())
          ? ''
          : ` · ${date.toLocaleString(document.documentElement.lang || undefined, { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
        if (!item.read) {
          button(t.mark, row, () => markItems([{ kind, id: item.id }], index));
        }
      });
      const nav = make('nav', '', result);
      nav.setAttribute('aria-label', t.load);
      const previous = button(t.previous, nav, () => fetchPage(data.page - 1, 'page'));
      previous.disabled = data.page <= 1;
      make('span', `${data.page} / ${data.pages}`, nav).dir = 'ltr';
      const next = button(t.next, nav, () => fetchPage(data.page + 1, 'page'));
      next.disabled = data.page >= data.pages;
    };
    const fetchPage = (page = 1, destination = '') =>
      run(async (active, focus) => {
        rememberSettings();
        clearResult();
        currentPage = page;
        const data = await request(`?page=${page}`);
        if (active()) {
          render(data);
          if (destination === 'page') focus(readingTarget(0));
          else if (destination) focus(result.querySelector('[aria-pressed="true"]'));
        }
      });
    load.hidden = false;
    if (!config.nonce) {
      load.hidden = true;
      loginPrompt();
    } else load.addEventListener('click', () => fetchPage(currentPage, 'page'));
    states.push({ root, purge, fetchPage, sessionExpired });
  });
  const dialog = document.querySelector('.pn-notifications-dialog');
  if (config.nonce && dialog && typeof dialog.showModal === 'function') {
    const state = states.find((entry) => dialog.contains(entry.root));
    const toolbar = dialog.querySelector('.pn-notifications-toolbar');
    const scrollGap = () => {
      dialog.style.scrollPaddingBlockStart = `${toolbar.getBoundingClientRect().height + 12}px`;
    };
    if (typeof ResizeObserver === 'function') new ResizeObserver(scrollGap).observe(toolbar);
    window.addEventListener('resize', scrollGap);
    openButtons.forEach((open) => {
      open.hidden = false;
      open.addEventListener('click', () => {
        if (!dialog.open) {
          // A rapid reopen can precede the previous dialog's queued close event.
          state?.purge(true);
          // WebKit can leave focus on the page after a click. Give the native dialog a return target.
          open.focus({ preventScroll: true });
          dialog.showModal();
        }
        scrollGap();
        state?.fetchPage();
      });
    });
    dialog
      .querySelector('[data-pn-close-notifications]')
      .addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      const link = event.target.closest('[data-notification-key] a');
      if (
        !link ||
        !link.hash ||
        link.target ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.href.split('#')[0] !== location.href.split('#')[0]
      )
        return;
      let target;
      try {
        target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      } catch {
        return;
      }
      if (!target || dialog.contains(target)) return;
      // Release the modal before native fragment navigation. Keep history and hash handlers intact.
      dialog.close();
      requestAnimationFrame(() => {
        if (dialog.open || !target.matches(':target') || !target.getClientRects().length) return;
        if (!target.hasAttribute('tabindex')) {
          target.tabIndex = -1;
          target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        }
        target.focus({ preventScroll: true });
      });
    });
    dialog.addEventListener('close', () => {
      if (!dialog.open) state?.purge(true);
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      countRequested = false;
      clearCount();
      states.forEach((state) => state.purge());
    } else loadCount();
  });
  window.addEventListener('pagehide', () => {
    countRequested = false;
    clearCount();
    states.forEach((state) => state.purge());
  });
  loadCount();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      countRequested = false;
      clearCount();
      loadCount();
    }
  });
  document.addEventListener('pagenest-pc-auth-change', () => {
    clearCount();
    states.forEach((state) => state.sessionExpired());
  });
})();
