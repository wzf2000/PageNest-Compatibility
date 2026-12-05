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
