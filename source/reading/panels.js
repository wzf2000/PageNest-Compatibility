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
