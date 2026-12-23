(() => {
  'use strict';
  let sequence = 0;
  // Static trusted drawings. Configuration can select a name, never SVG markup.
  const drawings = {
    dice: '<rect x="5" y="5" width="22" height="22" rx="5"/><circle cx="11" cy="11" r="1"/><circle cx="21" cy="11" r="1"/><circle cx="16" cy="16" r="1"/><circle cx="11" cy="21" r="1"/><circle cx="21" cy="21" r="1"/>',
    text: '<path d="M7 7h18M16 7v18M11 25h10M7 12V7m18 5V7"/>',
    dinosaur:
      '<path d="M5 25h6v-6l5-5V7h10v7h-6v5l-4 3v5m0-8h6M11 19l-6-5v7m11-11h5m-2 17h3"/><circle cx="23" cy="10" r=".7"/>',
    tiles:
      '<rect x="5" y="5" width="9" height="9" rx="2"/><rect x="18" y="5" width="9" height="9" rx="2"/><rect x="5" y="18" width="9" height="9" rx="2"/><rect x="18" y="18" width="9" height="9" rx="2"/>',
    fibonacci:
      '<rect x="5" y="5" width="22" height="22" rx="3"/><path d="M18 5v22M5 18h13m-5 0v9m0-4h5M7 24C7 15 13 8 25 8"/>',
    graduate: '<path d="m3 12 13-6 13 6-13 6-13-6Zm5 3v8c5 4 11 4 16 0v-8m5-3v10"/>',
    medal:
      '<circle cx="16" cy="21" r="8"/><path d="m9 14-4-10h8l3 9 3-9h8l-4 10m-7 3 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4Z"/>',
    image:
      '<rect x="4" y="5" width="24" height="22" rx="4"/><circle cx="11" cy="12" r="2"/><path d="m5 23 7-7 5 5 4-4 7 6"/>',
    cloud:
      '<path d="M9 24H7a5 5 0 0 1-1-10 8 8 0 0 1 15-4 7 7 0 0 1 4 14h-2m-7 4V16m-4 4 4-4 4 4"/>',
    braces: '<path d="M12 5H9v8l-4 3 4 3v8h3m8-22h3v8l4 3-4 3v8h-3M14 12l4 8m0-8-4 8"/>',
    clock: '<circle cx="16" cy="16" r="12"/><path d="M16 8v8l6 4M6 5l-2 3m22-3 2 3"/>',
    mine: '<circle cx="16" cy="16" r="7"/><path d="M16 3v4m0 18v4M3 16h4m18 0h4M7 7l3 3m12 12 3 3M7 25l3-3M22 10l3-3"/><circle cx="14" cy="13" r="1"/>',
    puzzle:
      '<rect x="4" y="4" width="24" height="24" rx="3"/><path d="M12 4v24m8-24v16M4 12h24M4 20h16m3 4h2M7 8h2m6 0h2m6 0h2M7 16h2m6 0h2m6 0h2M7 24h2m6 0h2"/>',
    encoding:
      '<path d="m10 5-6 5 6 5m12 2 6 5-6 5M15 8h11m-4-4 4 4-4 4M17 24H6m4-4-4 4 4 4M18 13l-4 6"/>',
    qr: '<path d="M4 4h9v9H4Zm15 0h9v9h-9ZM4 19h9v9H4ZM19 19h4v4h5v5h-9v-5m9-6v2M8 8h1m14 0h1M8 23h1"/>',
    sudoku:
      '<rect x="4" y="4" width="24" height="24" rx="2"/><path d="M12 4v24m8-24v24M4 12h24M4 20h24m-5-12h2M7 16h2m6 8h2m-2-8h2"/>',
    snake:
      '<path d="M5 25h17a5 5 0 0 0 0-10H11a5 5 0 0 1 0-10h10v7h-5m-7 8H5"/><circle cx="24" cy="7" r="1"/><path d="m28 6 2-1m-2 3h2"/>',
    tiers:
      '<rect x="5" y="5" width="9" height="5" rx="1"/><rect x="5" y="14" width="16" height="5" rx="1"/><rect x="5" y="23" width="23" height="5" rx="1"/>',
    heart:
      '<path d="M4 5h6v7H4m0 8h6v7H4m6-19h5v16h-5m5-8h5m0-2c0-4 4-5 6-2 3-3 7 0 4 4l-5 5-5-5Z"/>',
    shield:
      '<path d="M16 4c-4 4-8 4-11 4v10c0 5 5 8 11 11 6-3 11-6 11-11v-5M5 28 26 7l3-4-5 1L4 25m5-4 5 5"/>',
    evidence:
      '<path d="M18 4H6v24h19V16M10 10h6m-6 6h4m-4 6h9"/><circle cx="23" cy="9" r="5"/><path d="m27 13 3 3"/>',
    cards:
      '<path d="m9 5 17 3-3 20-17-3Z"/><rect x="4" y="9" width="18" height="19" rx="2"/><path d="M8 14h10m-10 5h7m-7 5h5"/>',
    flasks:
      '<path d="M4 4h8M6 4v9l-4 11c-1 3 1 4 3 4h7c3 0 4-2 3-4l-5-11V4m10 0h8m-6 0v9l-5 11c-1 3 1 4 3 4h7c2 0 4-2 3-4l-4-11V4M4 19h9m7 0h8"/>',
    bug: '<rect x="10" y="10" width="12" height="17" rx="6"/><path d="M13 10V6h6v4m-9 6H5m17 0h5M10 22l-5 4m17-4 5 4M10 12 5 8m17 4 5-4m-11 8v10"/>',
    route:
      '<circle cx="7" cy="25" r="3"/><circle cx="24" cy="7" r="3"/><path d="M10 25h10a5 5 0 0 0 0-10h-8a4 4 0 0 1 0-8h9m-4-3 4 3-4 3"/>',
    book: '<path d="M16 8C12 5 7 4 3 5v21c5-1 9 0 13 3 4-3 8-4 13-3V5c-4-1-9 0-13 3v21M7 11h5m-5 5h5m8-5h5m-5 5h5"/>',
    sliders:
      '<path d="M5 8h22M5 16h22M5 24h22"/><rect x="10" y="5" width="4" height="6" rx="1"/><rect x="20" y="13" width="4" height="6" rx="1"/><rect x="7" y="21" width="4" height="6" rx="1"/>',
    crop: '<path d="M8 3v21h21M3 8h21v21M12 12h8v8"/>',
    diff: '<path d="M4 5h10v22H4Zm14 0h10v22H18ZM7 11h4m-4 6h4m10-6h4m-2-2v4m-2 8h4"/>',
    nonogram:
      '<rect x="10" y="10" width="18" height="18" rx="1"/><path d="M16 10v18m6-18v18M10 16h18M10 22h18M5 12v2m0 4v2m0 4v2M12 5h2m4 0h2m4 0h2m-14 8 2 2m4 4 2 2m4-8 2 2m-14 10 2 2"/>',
    bulb: '<path d="M11 22c0-5-5-6-5-12a10 10 0 0 1 20 0c0 6-5 7-5 12ZM11 26h10m-8 4h6m-3-9v-7m-4-2 4 3 4-3"/>',
    markdown:
      '<rect x="3" y="6" width="26" height="21" rx="3"/><path d="M7 22V12l4 5 4-5v10m5-6 3 4 3-4m-3-5v9"/>',
    table:
      '<rect x="4" y="5" width="24" height="22" rx="2"/><path d="M4 12h24M4 20h24M12 12v15m8-15v15"/>',
    mask: '<path d="M3 11c5 2 8-5 13 1 5-6 8 1 13-1-1 10-5 14-13 10C8 25 4 21 3 11Z"/><path d="M7 15c2-2 4-2 6 0-2 3-4 3-6 0Zm12 0c2-2 4-2 6 0-2 3-4 3-6 0Z"/>',
    moon: '<path d="M19 3a13 13 0 1 0 10 21A13 13 0 0 1 19 3Z"/><path d="m18 22 1-7 3-3 1 5 4 3-1 4-4-1-2 2Z"/>',
    wolf: '<path d="m6 21 4-7 1-9 7 8 5 2 4 5-3 4-7-1-1 6-5-3-4 1-1-4-3-1Z"/><circle cx="18" cy="17" r=".7"/><path d="M26 3a4 4 0 1 0 3 6 4 4 0 0 1-3-6Z"/>',
    broom: '<path d="m24 3-9 14m-3-2 8 5-5 9-12-8 6-8Zm-5 5-2 5m6-2-2 5m6-2-2 5"/>',
    compare:
      '<path d="M3 5h10v22H3Zm16 0h10v22H19ZM3 12h10m6 0h10M3 20h10m6 0h10m-9-4h6m-4-2-2 2 2 2m2-4 2 2-2 2"/>',
    merge:
      '<path d="M4 4h9v8H4Zm15 0h9v8h-9ZM4 8h9m6 0h9M8 12v5h16v-5m-8 5v5m-3-3 3 3 3-3M8 24h16v5H8Z"/>',
    pivot:
      '<path d="M4 5h14v12H4Zm0 6h14M11 5v12m11-9h6v18H10v-5m12 5V14m-7 12v-5m12-11 1-2-2-1"/>',
    database:
      '<ellipse cx="16" cy="7" rx="11" ry="4"/><path d="M5 7v18c0 6 22 6 22 0V7M5 16c0 6 22 6 22 0m-14 6 3 2 3-2"/>',
    sprout:
      '<path d="M16 28V15M16 20C6 20 4 14 4 8c8 0 12 4 12 12Zm0-5C16 7 21 4 28 4c0 7-4 11-12 11ZM8 28h16"/>',
    constellation:
      '<path d="m6 24 9-17 11 9-8 11-12-3"/><circle cx="6" cy="24" r="2"/><circle cx="15" cy="7" r="2"/><circle cx="26" cy="16" r="2"/><circle cx="18" cy="27" r="2"/>',
    sand: '<path d="M10 20l2 9h12l2-9M13 25h10M4 11l9 4m9-5 6-3M12 3v2m3 3v2m2 5v2m3 1v3"/><circle cx="15" cy="4" r=".6"/><circle cx="18" cy="12" r=".6"/>',
    tool: '<rect x="5" y="5" width="22" height="22" rx="5"/><path d="M10 11h12m-12 5h12m-12 5h8"/>',
  };
  const badges = {
    calendar:
      '<rect x="19" y="19" width="12" height="12" rx="2"/><path d="M22 17v4m6-4v4m-9 3h12m-9 3h3"/>',
    trophy:
      '<path d="M21 19h9v4a4.5 4.5 0 0 1-9 0v-4Zm0 2h-2v2c0 2 1 3 3 3m8-5h2v2c0 2-1 3-3 3m-3 1v4m-3 0h6"/>',
    medal: '<circle cx="25" cy="26" r="5"/><path d="m22 21-2-5h4l1 5 2-5h4l-3 6"/>',
  };
  function icon(name) {
    const [base, badge] = name.split('-');
    const drawing = drawings[base] || drawings.tool;
    const wrapper = document.createElement('span');
    wrapper.className = 'pagenest-resource-icon';
    wrapper.setAttribute('aria-hidden', 'true');
    // All inserted markup comes exclusively from the static drawings above.
    wrapper.innerHTML =
      '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">' +
      (badges[badge]
        ? '<g transform="translate(0 0) scale(.82)">' +
          drawing +
          '</g><g class="pagenest-resource-icon-badge">' +
          badges[badge] +
          '</g>'
        : '<g transform="translate(2 2)">' + drawing + '</g>') +
      '</svg>';
    return wrapper;
  }
  const label = (options, key, fallback, count) =>
    (options.labels[key] || fallback).replaceAll('{count}', String(count ?? ''));
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function sections(root, options) {
    return options.sections.flatMap((config, index) => {
      const heading = root.querySelector('[data-pagenest-section="' + index + '"]');
      const list = root.querySelector('[data-pagenest-list="' + index + '"]');
      return heading ? [{ heading, list, config, index }] : [];
    });
  }
  function reveal(root, items, update = () => {}) {
    let id;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    if (!id) return;
    const item = items.find((item) => item.heading.dataset.pagenestAnchor === id);
    const target = item?.heading || document.getElementById(id);
    if (!target || !root.contains(target)) return;
    if (item?.details) item.details.open = true;
    let parent = target.parentElement;
    while (parent && parent !== root) {
      if (parent.tagName === 'DETAILS') parent.open = true;
      parent = parent.parentElement;
    }
    update();
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
  function fragments(root, items, update) {
    const run = () => reveal(root, items, update);
    window.addEventListener('hashchange', run);
    root.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      const url = new URL(link.href, location.href);
      if (url.origin === location.origin && url.pathname === location.pathname && url.hash)
        setTimeout(run, 0);
    });
    run();
  }
  function guide(root, options) {
    const items = sections(root, options).filter((item) => item.list && !item.config.start_list);
    if (!items.length) return;
    const rootId = ++sequence;
    for (const item of items) {
      const details = make('details', 'pagenest-content-reading');
      details.id = 'pagenest-reading-' + rootId + '-' + item.index;
      details.open = item.config.default_open !== false;
      const count = [...item.list.children].filter((node) => node.tagName === 'LI').length;
      const summary = make('summary', '', label(options, 'list', '{count} reading entries', count));
      item.list.before(details);
      details.append(summary, item.list);
      item.details = details;
    }
    const controls = make('div', 'pagenest-content-controls');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', label(options, 'controls', 'Reading view'));
    const overview = make('button', '', label(options, 'overview', 'Section overview'));
    const expand = make('button', '', label(options, 'expand', 'Expand reading lists'));
    const status = make('span', 'pagenest-content-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    for (const button of [overview, expand]) {
      button.type = 'button';
      button.setAttribute('aria-controls', items.map((item) => item.details.id).join(' '));
    }
    controls.append(overview, expand, status);
    items[0].heading.before(controls);
    function update() {
      const count = items.filter((item) => item.details.open).length;
      overview.setAttribute('aria-pressed', String(count === 0));
      expand.setAttribute('aria-pressed', String(count === items.length));
      status.textContent =
        count === 0
          ? label(options, 'closed', 'Lists are collapsed; expand a section to read.')
          : count === items.length
            ? label(options, 'opened', 'All reading lists are expanded.')
            : label(options, 'partial', 'Some reading lists are expanded.');
    }
    overview.addEventListener('click', () => {
      items.forEach((item) => (item.details.open = false));
      update();
    });
    expand.addEventListener('click', () => {
      items.forEach((item) => (item.details.open = true));
      update();
    });
    items.forEach((item) => item.details.addEventListener('toggle', update));
    update();
    fragments(root, items, update);
  }
  function resourceText(english, chinese, tw = chinese) {
    const lang = document.documentElement.lang;
    if (/^zh-(Hant|TW|HK|MO)\b/i.test(lang)) return tw;
    return /^zh\b/i.test(lang) ? chinese : english;
  }
  function searchKey(value) {
    return value.trim().normalize('NFKC').toLocaleLowerCase();
  }
  function searchWords(value) {
    return searchKey(value).split(/\s+/).filter(Boolean);
  }
  // Whole query words only. These hints apply to an exact, approved tool title.
  const toolAliases = new Map([
    ['你画我猜', ['画猜', '畫猜']],
    ['图片轻工坊', ['压图', '压缩图片', '图片压缩', '壓圖', '圖片壓縮']],
    ['markdown 工作台', ['md']],
    ['二维码生成', ['qr', 'qrcode']],
    ['文本对照', ['diff', '文本对比']],
    ['表格合并', ['合表', '拼表']],
    ['表格清洗', ['表格去重']],
  ]);
  // A pin is only an index into this render's public registry. Never rebuild a URL from storage.
  function toolPins(root, bar, featured, tools, matchesTool) {
    if (!tools.size || !window.HTMLDialogElement?.prototype.showModal) return;
    let scope;
    for (const { card } of tools.values()) {
      const id = card.dataset.resourcePinScope;
      if (scope && scope !== id) return;
      scope = id;
    }
    const key = 'pagenest-tool-pins-v1-' + scope;
    const limit = 4;
    function load() {
      const raw = localStorage.getItem(key);
      if (!raw || raw.length > 1024) return [];
      try {
        const list = JSON.parse(raw);
        if (!Array.isArray(list) || list.length > limit) return [];
        return [...new Set(list.filter((slug) => tools.has(slug)))];
      } catch {
        return [];
      }
    }
    let saved;
    try {
      saved = load();
    } catch {
      return;
    }
    const text = resourceText;
    const name = text('Pinned tools', '常用工具');
    const open = make('button', 'pagenest-resource-pin-open');
    open.type = 'button';
    open.title = name;
    open.setAttribute('aria-haspopup', 'dialog');
    open.setAttribute('aria-label', name);
    const star = make('span');
    star.setAttribute('aria-hidden', 'true');
    open.append(star, make('span', '', name));
    bar.append(open);
    const shortcuts = make('nav', 'pagenest-resource-pins');
    shortcuts.setAttribute(
      'aria-label',
      text('Pinned on this device', '本机常用工具', '本機常用工具'),
    );
    shortcuts.hidden = true;
    featured.before(shortcuts);
    let filtering = false;
    let shown = '';
    function update(active = filtering) {
      filtering = active;
      // Device groups are recommendations. A manual choice applies across them.
      const next = active ? [] : saved;
      const signature = next.join(' ');
      if (signature === shown) return;
      shown = signature;
      shortcuts.replaceChildren(
        ...next.map((slug) => {
          const { card, link, title } = tools.get(slug);
          const pin = make('a');
          pin.href = link.href;
          if (link.target) pin.target = link.target;
          if (link.rel) pin.rel = link.rel;
          pin.append(icon(card.dataset.resourceIcon || 'tool'), make('span', '', title));
          return pin;
        }),
      );
      shortcuts.hidden = !next.length;
    }
    function sync() {
      try {
        saved = load();
      } catch {
        saved = [];
      }
      star.textContent = saved.length ? '★' : '☆';
      update();
    }
    star.textContent = saved.length ? '★' : '☆';
    window.addEventListener('storage', (event) => {
      if (event.key === key || event.key === null) sync();
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) sync();
    });
    open.addEventListener('click', () => {
      const draft = new Set(saved);
      const dialog = make('dialog', 'pagenest-resource-pin-dialog');
      dialog.setAttribute('aria-label', name);
      const head = make('div', 'pagenest-resource-pin-head');
      const status = make('span');
      status.setAttribute('role', 'status');
      head.append(make('strong', '', name), status);
      const hint = make(
        'p',
        '',
        text(
          'Pin up to four across device groups. Saved in this browser only.',
          '仅存本机，最多 4 个，跨分组显示。',
          '僅存本機，最多 4 個，跨分組顯示。',
        ),
      );
      const list = make('div', 'pagenest-resource-pin-list');
      const finder = make('div', 'pagenest-resource-pin-finder');
      const query = make('input');
      query.type = 'search';
      query.autocomplete = 'off';
      query.placeholder = text(
        'Search all ' + tools.size + ' tools',
        '搜索全部 ' + tools.size + ' 个站内工具',
        '搜尋全部 ' + tools.size + ' 個站內工具',
      );
      query.setAttribute('aria-label', query.placeholder);
      const showAll = make('button', '', text('Show all', '显示全部', '顯示全部'));
      showAll.type = 'button';
      const feedback = make('p', 'pagenest-resource-pin-feedback');
      feedback.setAttribute('role', 'status');
      finder.append(query, showAll);
      const actions = make('div', 'pagenest-resource-pin-actions');
      const buttons = [
        text('Clear pins', '清空已选', '清空已選'),
        text('Cancel', '取消'),
        text('Save', '保存', '儲存'),
      ].map((label) => {
        const button = make('button', '', label);
        button.type = 'button';
        return button;
      });
      const [clear, cancel, save] = buttons;
      actions.append(...buttons);
      const inputs = new Map();
      function refresh() {
        for (const [slug, input] of inputs) {
          input.checked = draft.has(slug);
          input.disabled = !input.checked && draft.size >= limit;
        }
        status.textContent = draft.size + ' / ' + limit;
        clear.disabled = !draft.size;
        save.disabled = [...draft].join(' ') === saved.join(' ');
      }
      // Keep saved and currently visible tools near the top. The editor has its own scope.
      const ordered = new Set(saved);
      for (const card of root.querySelectorAll(
        '.pagenest-resource-card[data-resource-pin-scope]',
      )) {
        const slug = card.dataset.resourceSlug;
        if (!card.hidden && tools.get(slug)?.card === card) ordered.add(slug);
      }
      for (const slug of tools.keys()) ordered.add(slug);
      for (const slug of ordered) {
        const { title } = tools.get(slug);
        const row = make('label');
        const input = make('input');
        input.type = 'checkbox';
        input.autocomplete = 'off';
        input.addEventListener('change', () => {
          if (!input.checked) draft.delete(slug);
          else if (draft.size < limit) draft.add(slug);
          refresh();
          applyQuery();
          if (row.hidden) query.focus();
        });
        inputs.set(slug, input);
        row.append(input, make('span', '', title));
        list.append(row);
      }
      let firstChoice;
      function applyQuery() {
        const words = searchWords(query.value);
        let matches = 0;
        firstChoice = null;
        for (const [slug, input] of inputs) {
          const match = matchesTool(tools.get(slug).card, words);
          if (match) matches++;
          if (match && !input.disabled && !firstChoice) firstChoice = input;
          input.parentElement.toggleAttribute('hidden', !match && !input.checked);
        }
        showAll.toggleAttribute('hidden', !words.length);
        feedback.toggleAttribute('hidden', !words.length);
        const result = matches
          ? text('Matches · ' + matches, '匹配 ' + matches + ' 项', '符合 ' + matches + ' 項')
          : text('No matching tools', '没有匹配的工具', '沒有符合的工具');
        const message =
          draft.size === limit && matches && !firstChoice
            ? text(
                'Unpin a tool to add another',
                '已选满 4 个，取消一项后再选',
                '已選滿 4 個，取消一項後再選',
              )
            : result +
              (draft.size ? text(' · Pins stay visible', ' · 保留已选项', ' · 保留已選項') : '');
        if (feedback.textContent !== message) feedback.textContent = message;
      }
      function clearQuery() {
        query.value = '';
        applyQuery();
        query.focus();
      }
      showAll.addEventListener('click', clearQuery);
      query.addEventListener('input', () => {
        applyQuery();
        list.scrollTop = 0;
      });
      query.addEventListener('keydown', (event) => {
        if (event.defaultPrevented || !query.value) return;
        const composing = event.isComposing || event.keyCode === 229;
        if (event.key === 'Escape') {
          event.preventDefault();
          if (!composing) clearQuery();
        } else if (event.key === 'Enter' && !composing && firstChoice) {
          event.preventDefault();
          firstChoice.focus();
        }
      });
      clear.addEventListener('click', () => {
        draft.clear();
        refresh();
        applyQuery();
        cancel.focus();
      });
      cancel.addEventListener('click', () => dialog.close());
      save.addEventListener('click', () => {
        try {
          if (draft.size) localStorage.setItem(key, JSON.stringify([...draft]));
          else localStorage.removeItem(key);
        } catch {
          status.textContent = text(
            'Could not save in this browser.',
            '本机存储不可用，未保存。',
            '本機儲存無法使用，尚未儲存。',
          );
          return;
        }
        sync();
        dialog.close();
      });
      dialog.append(head, hint);
      if (tools.size > limit) {
        dialog.append(finder, feedback);
        if (window.matchMedia('(pointer: coarse)').matches) dialog.autofocus = true;
      }
      dialog.append(list, actions);
      dialog.addEventListener(
        'close',
        () => {
          dialog.remove();
          open.focus({ preventScroll: true });
        },
        { once: true },
      );
      root.append(dialog);
      refresh();
      applyQuery();
      dialog.showModal();
    });
    return update;
  }
  function resources(root, options) {
    const hidden = '[hidden], [aria-hidden="true"]';
    const omit = hidden + ', [data-pagenest-related], script, style, template';
    const items = sections(root, options)
      .filter((item) => item.list && !item.list.closest(hidden))
      .sort((a, b) =>
        a.heading.compareDocumentPosition(b.heading) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
    if (!items.length) return;
    const searchText = new WeakMap();
    const tools = new Map();
    function matchesTool(card, words, includeCategory = false) {
      const { text, aliases, category } = searchText.get(card);
      return words.every(
        (word) =>
          text.includes(word) ||
          aliases?.includes(word) ||
          (includeCategory && category.includes(word)),
      );
    }
    const cardsBySlug = new Map();
    const grouped = new Set();
    const relatedLinks = new Set();
    for (const item of items) {
      item.introductions = [];
      for (
        let node = item.heading.nextElementSibling;
        node && node !== item.list;
        node = node.nextElementSibling
      ) {
        if (node.tagName === 'P') item.introductions.push({ node, hidden: node.hidden });
      }
      item.list.classList.add('pagenest-resource-grid');
      item.heading.dataset.category = item.index;
      item.list.dataset.category = item.index;
      // Exclude author-hidden entries before filters start toggling visibility.
      item.cards = [...item.list.children].filter(
        (el) =>
          el.tagName === 'LI' && !el.matches(hidden) && !el.querySelector('a')?.closest(hidden),
      );
      const category = searchKey(item.config.label || item.heading.textContent);
      for (const card of item.cards) {
        const original = card.cloneNode(true);
        original.querySelectorAll(omit).forEach((node) => node.remove());
        const entry = { text: searchKey(original.textContent), category };
        searchText.set(card, entry);
        card.classList.add('pagenest-resource-card');
        const content = make('div', 'pagenest-resource-card-content');
        while (card.firstChild) content.append(card.firstChild);
        card.append(icon(card.dataset.resourceIcon || 'tool'), content);
        const link = content.querySelector('a');
        if (link) {
          link.classList.add('pagenest-resource-card-title');
          // Use the server's pin eligibility for aliases too. Never search URLs or slugs.
          const { resourcePinScope: scope, resourceSlug: slug } = card.dataset;
          const title = original.querySelector('a')?.textContent.trim();
          if (
            scope &&
            /^[1-9]\d*$/.test(scope) &&
            slug &&
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
            title &&
            link.hasAttribute('href') &&
            link.origin === location.origin &&
            !link.username &&
            !link.password
          ) {
            tools.set(slug, { card, link, title });
            entry.aliases = toolAliases.get(searchKey(title));
          }
          const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
          let afterTitle = false;
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (link.contains(node)) {
              afterTitle = true;
              continue;
            }
            if (afterTitle && node.textContent.trim()) {
              node.textContent = node.textContent.replace(/^\s*—\s*/, '');
              break;
            }
          }
        }
        if (card.dataset.resourceSlug) cardsBySlug.set(card.dataset.resourceSlug, card);
      }
    }
    for (const item of items) {
      for (const card of item.cards) {
        const parent = cardsBySlug.get(card.dataset.resourceParent);
        const related = parent?.querySelector('[data-pagenest-related]');
        if (!related?.querySelector('a')) continue;
        related.hidden = false;
        relatedLinks.add(related);
        related.setAttribute('aria-label', label(options, 'related', 'Related entries'));
        grouped.add(card);
      }
    }
    const ui = make('div', 'pagenest-resource-controls');
    const searchLabel = make('label', '', label(options, 'search', 'Search resources'));
    const input = make('input');
    input.type = 'search';
    input.placeholder = label(options, 'placeholder', 'Name or keyword');
    input.autocomplete = 'off';
    searchLabel.append(input);
    const categoryLabel = make('label', '', label(options, 'category', 'Resource category'));
    const select = make('select');
    const all = make('option', '', label(options, 'all', 'All categories'));
    all.value = '';
    select.append(all);
    categoryLabel.append(select);
    const reset = make('button', '', label(options, 'reset', 'Reset filters'));
    reset.type = 'button';
    const count = make('p', 'pagenest-resource-count');
    count.setAttribute('role', 'status');
    count.setAttribute('aria-live', 'polite');
    ui.append(searchLabel, categoryLabel, reset, count);
    let scene = '';
    let manualScene = false;
    const sceneKey = 'pagenest-resource-scene';
    function chooseScene(value) {
      scene = value;
      manualScene = true;
      try {
        sessionStorage.setItem(sceneKey, value || 'all');
      } catch {
        // Keep the choice in memory when browser storage is unavailable.
      }
    }
    const sceneButtons = [];
    if (items.some((item) => item.cards.some((card) => card.dataset.resourceScene))) {
      const narrow = window.matchMedia('(max-width: 767px)');
      const viewportScene = () => (narrow.matches ? 'mobile' : 'desktop');
      scene = viewportScene();
      try {
        const saved = sessionStorage.getItem(sceneKey);
        if (['all', 'mobile', 'desktop'].includes(saved)) {
          manualScene = true;
          scene = saved === 'all' ? '' : saved;
        }
      } catch {
        // Browser storage is optional.
      }
      narrow.addEventListener('change', () => {
        if (!manualScene) {
          const focused = root.contains(document.activeElement) ? document.activeElement : null;
          scene = viewportScene();
          filter();
          // Reordering groups detaches their links, even for tools shared by both devices.
          if (ranked.length && focused?.closest('.pagenest-resource-card')) {
            const target = focused.closest('[hidden]')
              ? ui.hidden
                ? filterButton
                : input
              : focused;
            target.focus();
          }
        }
      });
      const scenes = make('div', 'pagenest-resource-scenes');
      scenes.setAttribute('role', 'group');
      const legend = make(
        'span',
        'pagenest-resource-scene-label',
        label(options, 'scene', 'Usage scenario'),
      );
      legend.id = 'pagenest-resource-scene-' + ++sequence;
      scenes.setAttribute('aria-labelledby', legend.id);
      scenes.append(legend);
      for (const [value, key, fallback] of [
        ['', 'scene_all', 'All devices'],
        ['mobile', 'scene_mobile', 'Mobile'],
        ['desktop', 'scene_desktop', 'Desktop'],
      ]) {
        const button = make('button', '', label(options, key, fallback));
        button.type = 'button';
        button.dataset.scene = value;
        button.addEventListener('click', () => {
          chooseScene(value);
          filter();
        });
        scenes.append(button);
        sceneButtons.push(button);
      }
      count.before(scenes);
    }
    for (const item of items) {
      const option = make('option', '', item.config.label || item.heading.textContent);
      option.value = String(item.index);
      select.append(option);
    }
    const empty = make(
      'p',
      'pagenest-resource-empty',
      label(options, 'empty', 'No matching resources. Try another keyword.'),
    );
    empty.hidden = true;
    const toggle = grouped.size ? make('button', 'pagenest-resource-toggle') : null;
    if (toggle) {
      toggle.type = 'button';
      const listIds = [];
      for (const item of items) {
        if (!item.list.id) item.list.id = 'pagenest-resources-' + ++sequence;
        listIds.push(item.list.id);
      }
      toggle.setAttribute('aria-controls', listIds.join(' '));
      ui.append(toggle);
    }
    // Keep original nodes/anchors and document order; configuration owns taxonomy/order.
    const directory = make('div', 'pagenest-resource-directory');
    const results = make('div', 'pagenest-resource-results');
    const categories = make('div', 'pagenest-resource-categories');
    categories.setAttribute('role', 'group');
    categories.setAttribute('aria-label', label(options, 'category', 'Resource category'));
    const categoryButtons = [];
    for (const option of select.options) {
      const button = make('button', '', option.textContent);
      button.type = 'button';
      button.dataset.categoryValue = option.value;
      button.addEventListener('click', () => {
        select.value = option.value;
        filter();
      });
      categories.append(button);
      categoryButtons.push(button);
    }
    const deviceOrdered = items.some((item) => item.config.device_order);
    const ranked = [...cardsBySlug.values()]
      .filter((card) => Number(card.dataset.resourceRank) > 0)
      .sort((a, b) => Number(a.dataset.resourceRank) - Number(b.dataset.resourceRank));
    // Move the original accessible title and related links back to their exact source positions.
    const featuredParts = new WeakMap();
    function presentPick(card, selected) {
      let parts = featuredParts.get(card);
      if (!parts) {
        if (!selected) return;
        const content = card.querySelector('.pagenest-resource-card-content');
        const title = content.querySelector('.pagenest-resource-card-title');
        const related = content.querySelector('[data-pagenest-related]');
        const source = content.cloneNode(true);
        source
          .querySelectorAll(omit + ', .pagenest-resource-card-title')
          .forEach((node) => node.remove());
        const blurb = make(
          'span',
          'pagenest-resource-blurb',
          card.dataset.resourceBlurb || source.textContent.trim(),
        );
        const titleSlot = document.createComment('title');
        title.before(titleSlot);
        const relatedSlot = document.createComment('related');
        related?.before(relatedSlot);
        parts = { content, title, titleSlot, related, relatedSlot, blurb };
        featuredParts.set(card, parts);
      }
      const { content, title, titleSlot, related, relatedSlot, blurb } = parts;
      if (selected === content.hidden) return;
      content.hidden = selected;
      if (selected) {
        card.append(title, blurb);
        if (related) card.append(related);
      } else {
        titleSlot.after(title);
        if (related) relatedSlot.after(related);
        blurb.remove();
      }
    }
    const featured = make('section', 'pagenest-resource-featured');
    featured.setAttribute('aria-label', label(options, 'featured', 'Featured tools'));
    const featuredLinks = make('ul', 'pagenest-resource-featured-links');
    featured.append(featuredLinks);
    const bar = make('div', 'pagenest-resource-filter-bar');
    const filterButton = make(
      'button',
      'pagenest-resource-filter-toggle',
      label(options, 'filters', 'Search and filter'),
    );
    const allDevices = make(
      'button',
      'pagenest-resource-all-devices',
      label(options, 'scene_all', 'All devices'),
    );
    const detail = make('span', 'pagenest-resource-count-detail');
    const compact = make('span', 'pagenest-resource-count-compact');
    if (ranked.length) {
      compact.setAttribute('aria-hidden', 'true');
      count.append(detail, compact);
      root.classList.add('pagenest-resource-curated');
      for (const item of deviceOrdered ? [] : items) {
        item.cards.sort(
          (a, b) =>
            (Number(a.dataset.resourceRank) || Infinity) -
            (Number(b.dataset.resourceRank) || Infinity),
        );
        item.list.append(...item.cards);
      }
      ui.id = 'pagenest-resource-filters-' + ++sequence;
      ui.hidden = true;
      filterButton.type = allDevices.type = 'button';
      filterButton.setAttribute('aria-controls', ui.id);
      filterButton.setAttribute('aria-expanded', 'false');
      filterButton.addEventListener('click', () => {
        ui.hidden = !ui.hidden;
        filterButton.setAttribute('aria-expanded', String(!ui.hidden));
        if (!ui.hidden) input.focus();
      });
      ui.addEventListener('keydown', (event) => {
        if (
          event.key !== 'Escape' ||
          event.isComposing ||
          event.keyCode === 229 ||
          (event.target === input && input.value) ||
          event.defaultPrevented
        )
          return;
        event.preventDefault();
        ui.hidden = true;
        filterButton.setAttribute('aria-expanded', 'false');
        filterButton.focus();
      });
      allDevices.addEventListener('click', () => {
        chooseScene('');
        filter();
        filterButton.focus();
      });
      bar.append(filterButton, count, allDevices);
      categories.hidden = true;
    }
    function sectionStart(item) {
      const previous = item.heading.previousElementSibling;
      return previous?.matches('span[id]') && previous.id === item.heading.dataset.pagenestAnchor
        ? previous
        : item.heading;
    }
    const first = deviceOrdered ? sectionStart(items[0]) : items[0].heading;
    // Introductory editorial lists remain source-owned; reuse only their authorized links.
    const shortcutGroups = [];
    const summaries = [];
    for (const node of [...root.children]) {
      if (node === first) break;
      if (ranked.length && node.tagName === 'P' && !node.id && !node.children.length)
        summaries.push(node);
      if (!['UL', 'OL'].includes(node.tagName) || node.hasAttribute('data-pagenest-list')) continue;
      const links = [...node.querySelectorAll('li > a[href], li > p > a[href]')];
      if (!links.length || links.length > 8) continue;
      const shortcuts = make('div', 'pagenest-resource-shortcuts');
      const heading = node.previousElementSibling;
      const entries = links.map((link) => {
        const shortcut = link.cloneNode(true);
        shortcuts.append(shortcut);
        return { shortcut, card: cardsBySlug.get(link.closest('li')?.dataset.resourceSlug) };
      });
      shortcutGroups.push({
        shortcuts,
        entries,
        heading: heading?.matches('h2,h3,h4') ? heading : null,
      });
      node.before(shortcuts);
      node.hidden = true;
    }
    for (let node = first; node;) {
      const next = node.nextSibling;
      results.append(node);
      node = next;
    }
    // Leave independent siblings in their source positions; move each heading, introduction
    // and list together into the corresponding section slot.
    const slots = [];
    if (
      deviceOrdered &&
      items.every((item) => item.heading.parentNode === results && item.list.parentNode === results)
    ) {
      for (const item of items) {
        const start = sectionStart(item);
        const slot = document.createComment('resource-section');
        start.before(slot);
        slots.push(slot);
        item.nodes = [];
        for (let node = start; node; node = node.nextSibling) {
          item.nodes.push(node);
          if (node === item.list) break;
        }
        item.option = [...select.options].find((option) => option.value === String(item.index));
        item.categoryButton = categoryButtons.find(
          (button) => button.dataset.categoryValue === String(item.index),
        );
      }
    }
    let orderedScene = '';
    function orderSections() {
      if (!slots.length || orderedScene === scene) return;
      const ordered = [...items].sort(
        (a, b) =>
          (a.config.device_order?.[scene] ?? Infinity) -
          (b.config.device_order?.[scene] ?? Infinity),
      );
      const selected = select.value;
      ordered.forEach((item, index) => {
        slots[index].after(...item.nodes);
        const available =
          !scene || item.cards.some((card) => [scene, 'both'].includes(card.dataset.resourceScene));
        if (available) select.append(item.option);
        else item.option.remove();
        item.categoryButton.hidden = !available;
        categories.append(item.categoryButton);
      });
      select.value = [...select.options].some((option) => option.value === selected)
        ? selected
        : '';
      orderedScene = scene;
    }
    results.prepend(empty);
    directory.append(categories, results);
    if (ranked.length) {
      // Filtering removes the picks. Keep the active field in place as results change.
      root.prepend(bar, ui, featured);
      if (toggle) ui.after(toggle);
    } else root.prepend(ui);
    root.append(directory, ...summaries);
    root.classList.add('pagenest-resource-directory-ready');
    const updatePins = ranked.length ? toolPins(root, bar, featured, tools, matchesTool) : null;
    const emptyMessage = empty.firstChild;
    const noMatches = empty.textContent;
    const recover = make('button', 'pagenest-resource-recover');
    recover.type = 'button';
    recover.hidden = true;
    let canWiden = false;
    if (ranked.length) empty.append(recover);
    function firstResult() {
      return results.querySelector(
        '.pagenest-resource-card:not([hidden]) .pagenest-resource-card-title[href]',
      );
    }
    // Offer a wider search only after a miss. Never switch the device group while typing.
    function recovery(words) {
      canWiden = false;
      recover.toggleAttribute('hidden', !words.length);
      if (!words.length) {
        setText(emptyMessage, noMatches);
        return;
      }
      let elsewhere = 0;
      let onDevice = 0;
      for (const item of items) {
        for (const card of item.cards) {
          if (!matchesTool(card, words, true)) continue;
          elsewhere++;
          if (!scene || [scene, 'both'].includes(card.dataset.resourceScene)) onDevice++;
        }
      }
      const count = onDevice || elsewhere;
      canWiden = count > 0;
      const scope = onDevice
        ? resourceText('all categories', '全部分类', '全部分類')
        : select.value
          ? resourceText('all devices and categories', '全部设备和分类', '全部裝置和分類')
          : resourceText('all devices', '全部设备', '全部裝置');
      setText(
        emptyMessage,
        count
          ? resourceText(
              'No matches in this selection',
              '当前筛选下没有匹配项',
              '目前篩選下沒有符合項目',
            )
          : noMatches,
      );
      setText(
        recover,
        count
          ? resourceText(
              'Show matches across ' + scope + ' (' + count + ')',
              '查看' + scope + '的 ' + count + ' 个结果',
              '查看' + scope + '的 ' + count + ' 個結果',
            )
          : resourceText('Clear search', '清除搜索', '清除搜尋'),
      );
      recover.onclick = () => {
        if (count) {
          if (!onDevice) chooseScene('');
          select.value = '';
        } else input.value = '';
        filter();
        const target = count && firstResult();
        (target || (ui.hidden ? filterButton : input)).focus();
      };
    }
    let expanded = false;
    function setAria(button, name, active) {
      if (button.getAttribute(name) !== String(active)) button.setAttribute(name, String(active));
    }
    function setText(node, text) {
      if (node.textContent !== text) node.textContent = text;
    }
    function filter() {
      orderSections();
      let total = 0;
      let visible = 0;
      const words = searchWords(input.value);
      const automatic = words.length > 0 || select.value !== '' || scene !== '';
      for (const button of sceneButtons)
        setAria(button, 'aria-pressed', button.dataset.scene === scene);
      for (const related of relatedLinks) related.toggleAttribute('hidden', scene !== '');
      for (const item of items) {
        for (const card of item.cards) {
          const match =
            (!select.value || select.value === String(item.index)) &&
            (!scene || [scene, 'both'].includes(card.dataset.resourceScene)) &&
            matchesTool(card, words, true);
          const show = match && (!grouped.has(card) || expanded || automatic);
          card.toggleAttribute('hidden', !show);
          if (match) total++;
          if (show) visible++;
        }
      }
      for (const { shortcuts, entries, heading } of shortcutGroups) {
        for (const { shortcut, card } of entries)
          shortcut.toggleAttribute('hidden', automatic && (!card || card.hidden));
        const hide =
          (ranked.length > 0 && entries.every(({ card }) => card)) ||
          entries.every(({ shortcut }) => shortcut.hidden);
        shortcuts.toggleAttribute('hidden', hide);
        heading?.toggleAttribute('hidden', hide);
      }
      if (ranked.length) {
        const anchored = items.some(
          (item) => '#' + encodeURIComponent(item.heading.dataset.pagenestAnchor) === location.hash,
        );
        const picks =
          words.length || select.value || anchored
            ? []
            : ranked.filter((card) => !card.hidden).slice(0, 4);
        for (const item of items) {
          for (const card of item.cards) {
            if (card.parentElement === featuredLinks && !picks.includes(card)) {
              presentPick(card, false);
              featuredParts.get(card).cardSlot.replaceWith(card);
            }
          }
        }
        for (const [index, card] of picks.entries()) {
          presentPick(card, true);
          if (card.parentElement !== featuredLinks) {
            const parts = featuredParts.get(card);
            parts.cardSlot = document.createComment('featured-card');
            card.before(parts.cardSlot);
          }
          if (featuredLinks.children[index] !== card)
            featuredLinks.insertBefore(card, featuredLinks.children[index] || null);
        }
        featured.toggleAttribute('hidden', !picks.length);
        allDevices.toggleAttribute('hidden', !scene);
        updatePins?.(Boolean(words.length || select.value || anchored));
      }
      // Only decide group visibility after featured cards are in their final positions.
      for (const item of items) {
        const hide = item.cards.every(
          (card) => card.hidden || card.parentElement === featuredLinks,
        );
        item.heading.toggleAttribute('hidden', hide);
        item.list.toggleAttribute('hidden', hide);
        for (const introduction of item.introductions)
          introduction.node.toggleAttribute('hidden', introduction.hidden || hide);
      }
      for (const button of categoryButtons)
        setAria(button, 'aria-pressed', button.dataset.categoryValue === select.value);
      if (toggle) {
        toggle.toggleAttribute('hidden', automatic);
        setAria(toggle, 'aria-expanded', expanded || automatic);
        setText(
          toggle,
          expanded
            ? label(options, 'hide_related', 'Collapse related entries')
            : label(options, 'show_related', 'Show all related entries'),
        );
      }
      let message = automatic
        ? label(options, 'filtered_count', '{count} matching entries', total)
        : label(options, 'count', '{count} entries', total);
      if (!automatic && !expanded && grouped.size)
        message +=
          ' · ' + label(options, 'group_hint', 'Related entries appear in their parent cards');
      if (ranked.length) {
        const device =
          sceneButtons.find((button) => button.dataset.scene === scene)?.textContent || '';
        setText(detail, scene ? device + ' · ' + message : message);
        setText(compact, [device, total].filter((part) => part !== '').join(' · '));
      } else setText(count, message);
      if (ranked.length && !visible) recovery(words);
      empty.toggleAttribute('hidden', visible !== 0);
    }
    toggle?.addEventListener('click', () => {
      expanded = !expanded;
      filter();
    });
    input.addEventListener('input', filter);
    input.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (
        ranked.length &&
        event.key === 'Enter' &&
        input.value.trim() &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        const first = firstResult() || (!empty.hidden && canWiden && recover);
        if (first) {
          event.preventDefault();
          first.focus();
        }
      }
      if (event.key === 'Escape' && input.value) {
        event.preventDefault();
        input.value = '';
        filter();
      }
    });
    select.addEventListener('change', filter);
    reset.addEventListener('click', () => {
      input.value = '';
      select.value = '';
      if (sceneButtons.length) chooseScene('');
      expanded = false;
      filter();
      input.focus();
    });
    // On Back without a live page, restore only a still-published group. Never save search text.
    if (ranked.length && deviceOrdered) {
      const key = ui.id + '-category';
      if (
        !location.hash &&
        performance.getEntriesByType('navigation')[0]?.type === 'back_forward'
      ) {
        const anchor = history.state?.[key];
        const item = anchor && items.find((item) => item.heading.dataset.pagenestAnchor === anchor);
        if (item) select.value = String(item.index);
      }
      root.addEventListener('click', (event) => {
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          !event.target.closest('.pagenest-resource-card-title[href]') ||
          location.hash
        )
          return;
        const state = history.state;
        if (state !== null && Object.getPrototypeOf(state) !== Object.prototype) return;
        const item = items.find((item) => String(item.index) === select.value);
        const anchor = item?.heading.dataset.pagenestAnchor;
        if (anchor === state?.[key]) return;
        try {
          const next = { ...state };
          if (anchor) next[key] = anchor;
          else delete next[key];
          history.replaceState(next, '');
        } catch {
          // A restricted history API must not interfere with native links.
        }
      });
    }
    filter();
    function follow() {
      let id;
      try {
        id = decodeURIComponent(location.hash.slice(1));
      } catch {
        return;
      }
      const item = items.find((item) => item.heading.dataset.pagenestAnchor === id);
      if (!item) return;
      input.value = '';
      select.value = '';
      if (scene && !item.cards.some((card) => [scene, 'both'].includes(card.dataset.resourceScene)))
        scene = '';
      expanded = item.cards.some((card) => grouped.has(card));
      filter();
      reveal(root, items);
    }
    window.addEventListener('hashchange', follow);
    root.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (link?.hash && link.origin === location.origin && link.pathname === location.pathname)
        setTimeout(follow, 0);
    });
    follow();
  }
  function run() {
    document.querySelectorAll('[data-pagenest-content]').forEach((root) => {
      if (root.dataset.pagenestEnhanced) return;
      let options;
      try {
        options = JSON.parse(root.dataset.pagenestOptions);
      } catch {
        return;
      }
      root.dataset.pagenestEnhanced = '1';
      if (root.dataset.pagenestContent === 'guide') guide(root, options);
      if (root.dataset.pagenestContent === 'resources') resources(root, options);
    });
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
