const { test, expect } = require('@playwright/test');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const readingAssets = process.env.PAGENEST_TEST_READING_ASSETS || path.join(root, 'assets');
test('no-script header controls stay hidden while original account and search remain available', async ({
  browser,
}) => {
  test.skip(!process.env.PAGENEST_TEST_THEME_ROOT, 'requires theme header styles');
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.route('**/*', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }),
  );
  await page.goto('http://controls.fixture.test/');
  const styles = [
    path.join(root, 'assets/notifications.css'),
    path.join(root, 'assets/reading-center.css'),
    path.join(process.env.PAGENEST_TEST_THEME_ROOT, 'assets/presentation.css'),
  ]
    .map((asset) => fs.readFileSync(asset, 'utf8'))
    .join('\n');
  await page.setContent(
    `<style>${styles}</style><body class="pagenest-site"><header><div class="pagenest-header-actions"><button class="pn-header-notifications" data-pn-open-notifications hidden>Notifications</button><button class="pagenest-cycle-mode" data-pagenest-cycle-mode hidden>Appearance</button></div><details class="pagenest-account-menu" open><summary>My account</summary><a href="/login">Log in</a><button data-pn-open-reading hidden>My reading</button></details><details class="pagenest-header-search"><summary>Search</summary><form><input type="search"></form></details></header></body>`,
  );
  await expect(page.locator('[data-pn-open-notifications]')).toBeHidden();
  await expect(page.locator('[data-pn-open-reading]')).toBeHidden();
  await expect(page.locator('[data-pagenest-cycle-mode]')).toBeHidden();
  await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
  await page.locator('.pagenest-header-search > summary').click();
  await expect(page.getByRole('searchbox')).toBeVisible();
  await context.close();
});
test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const host = new URL(route.request().url()).hostname;
    return ['127.0.0.1', 'localhost'].includes(host) ? route.continue() : route.abort();
  });
});
const text = {
  reading: 'My reading',
  notes: 'Comments and notes',
  continue: 'Continue reading',
  refresh: 'Refresh records',
  devicePrompt: 'Enable the option above to keep reading here.',
  deviceLoadError: 'Could not load the device reading list. Try again.',
  retry: 'Retry',
  manage: 'Manage device records',
  deviceEnabled: 'Device memory enabled.',
  deviceDisabled: 'Device memory disabled and records cleared.',
  deviceCleared: 'Device records cleared.',
  filter: 'Filter records',
  backup: 'Backup and import',
  privateIntro: 'Your records load only when you choose to view them.',
  device: 'On this device',
  consent: 'Remember my reading on this device',
  confirmDeviceDisable:
    'Clear recent and later in this browser only? Account records stay unchanged.',
  disableAndClear: 'Turn off and clear',
  confirmDeviceClear:
    'Clear all %s records in this browser? Device memory stays on. Account records remain.',
  undoDeviceRemoval: 'Undo removal',
  deviceRemoved: 'Removed one record from this device.',
  deviceRestored: 'Device record restored.',
  deviceRestricted: 'This article is no longer available.',
  deviceChanged: 'Device records changed. No action was taken.',
  undoCheckFailed: 'Could not check the article. Try undoing again.',
  filterTitles: 'Filter by title',
  clearTitleFilter: 'Clear title filter',
  noMatchingTitles: 'No matching titles. Try another keyword.',
  deviceKind: 'Record type',
  deviceOrder: 'Sort by reading time',
  newestFirst: 'Newest first',
  oldestFirst: 'Oldest first',
  noReadingDate: 'Date unknown',
  notLater: 'Not in Read later',
  withChapter: 'Saved chapter',
  fromStart: 'From the beginning',
  deviceTotal: 'Total %s',
  resetFilter: 'Reset filters',
  noDeviceMatches: 'No records match these filters.',
  findDevice: 'Find',
  organizeLater: 'Organize Read later',
  removeRecord: 'Remove record',
  keepPosition: 'Keep reading positions',
  laterScope:
    'Remove selected articles from Read later on this device. Recent reading, saved positions and account records stay unchanged.',
  selectShown: 'Select all shown (%s)',
  moveLater: 'Remove (%s)',
  laterMoved: 'Removed from Read later on this device (%s).',
  laterRestored: 'Restored to Read later on this device.',
  laterChanged: 'The list changed. No changes made. Refresh and review the list.',
  deviceHelp: 'Optional browser storage; article IDs are checked with the site.',
  deviceSummary: 'Stored on this device only. No device sync.',
  help: 'How this works',
  unavailable: 'Storage unavailable',
  clear: 'Clear device records',
  recent: 'Recent reading',
  later: 'Read later',
  remove: 'Remove',
  empty: 'No records to show.',
  records: 'My comments and private notes',
  privateHelp: 'Private text stays in page memory.',
  login: 'Sign in',
  load: 'Load my records',
  more: 'Load more',
  all: 'All records',
  public: 'Public comments',
  author_only: 'Private notes',
  needs_review: 'Reference needs review',
  q: 'Search my text and references',
  search: 'Search records',
  loading: 'Loading…',
  error: 'Could not load records.',
  edit: 'Edit text',
  save: 'Save text',
  cancel: 'Cancel',
  delete: 'Delete',
  confirmDelete: 'Delete?',
  conflict: 'The record changed. Reload and compare before saving.',
  reviewHelp: 'The original paragraph changed. Review the preserved reference.',
  relink: 'Choose a replacement paragraph',
  replace: 'Replace saved reference',
  choose: 'Choose a paragraph',
  export: 'Export my records as JSON',
  import: 'Import a JSON backup',
  importHelp: 'Imported records remain private.',
  imported: 'Import processed.',
  importChecking: 'Checking complete backup…',
  importInvalid:
    'Nothing was imported. Select the complete original backup; JSON or format is invalid.',
  importTooLarge: 'Nothing was imported. One record exceeds 5 MB.',
  importUnreadable: 'Nothing was imported. File unreadable; select the complete original backup.',
  importFileInterrupted:
    'Import stopped: confirmed %1$s records; %2$s failed. File unreadable; select the complete original backup.',
  importProgress: 'Processed %1$s records; %2$s failed.',
  importComplete: 'Import finished: processed %1$s records; %2$s failed.',
  importInterrupted:
    'Import stopped: confirmed %1$s records; %2$s failed. Restore the connection and choose the same exported backup to retry.',
  savedLater: 'Saved for later.',
  enableFirst: 'Enable device memory first.',
};
async function fixture(page, width, extra = '') {
  await page.setViewportSize({ width, height: 900 });
  await page.route('**/reading-center-origin', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }),
  );
  await page.goto('/reading-center-origin');
  await page.setContent(
    `<style>body{font:16px system-ui;margin:24px auto;padding:0 16px;max-width:800px}${fs.readFileSync(path.join(readingAssets, 'reading-center.css'), 'utf8')}</style><article class="entry-content"><h1>Reading and learning</h1><h2 id="stable">A stable author heading</h2><button data-pn-save-later hidden>Read later on this device</button><span data-pn-later-status></span></article><section class="pn-reading" data-pn-reading><h2>My reading</h2><div data-pn-device></div><hr><div data-pn-records></div></section>${extra}`,
  );
  await page.evaluate((text) => {
    window.PageNestReading = {
      text,
      api: location.origin + '/records/',
      resolve: location.origin + '/resolve',
      nonce: 'synthetic',
      login: location.origin + '/login',
      current: { id: 1, headings: ['stable'] },
    };
  }, text);
  await page.route('**/resolve', (route) =>
    route.fulfill({
      json: {
        items: [
          { id: 1, title: 'Public article', url: locationUrl('/article/1'), headings: ['stable'] },
        ],
      },
    }),
  );
  await page.addScriptTag({
    content: fs.readFileSync(path.join(readingAssets, 'reading-center.js'), 'utf8'),
  });
}
function locationUrl(value) {
  return (process.env.PAGENEST_TEST_ORIGIN || 'http://127.0.0.1:18780') + value;
}
const record = {
  id: 11,
  post_id: 1,
  post_title: 'Learning safely',
  location_url: locationUrl('/article/1#block'),
  post_url: locationUrl('/article/1'),
  text: 'Private synthetic note',
  quote: 'Saved reference',
  visibility: 'author_only',
  association: 'needs_review',
  version: 'original',
};
for (const width of [1440, 390]) {
  test(`device opt-in, paging and version conflict at ${width}px`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let edited;
    await page.route('**/records/my-records?*', (route) => {
      const next = new URL(route.request().url()).searchParams.get('cursor');
      return route.fulfill({
        json: { items: next ? [record] : [], next_cursor: next ? null : 70 },
      });
    });
    await page.route('**/records/notes/11', (route) => {
      edited = route.request().postDataJSON();
      return route.fulfill({ status: 409, json: { code: 'version_conflict' } });
    });
    await fixture(page, width);
    expect(await page.evaluate(() => localStorage.getItem('pagenest.reading.v1'))).toBeNull();
    await page.getByLabel(text.consent).check();
    await page.getByRole('button', { name: 'Read later on this device', exact: true }).click();
    await expect(page.locator('[data-pn-device]')).toContainText('Public article');
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('pagenest.reading.v1')),
    );
    expect(stored.items[0]).toEqual({
      id: 1,
      time: expect.any(Number),
      later: true,
      anchor: 'stable',
    });
    await page.getByRole('tab', { name: text.notes, exact: true }).click();
    await page.getByRole('button', { name: text.load, exact: true }).click();
    await expect(page.getByRole('button', { name: text.more, exact: true })).toBeVisible();
    await page.getByRole('button', { name: text.more, exact: true }).click();
    await expect(page.locator('.pn-reading-note-text')).toHaveText(record.text);
    await page.getByRole('button', { name: text.edit, exact: true }).click();
    await page.getByLabel(text.edit, { exact: true }).fill('Unsaved private edit');
    await page.getByRole('button', { name: text.save, exact: true }).click();
    await expect(page.getByLabel(text.edit, { exact: true })).toHaveValue('Unsaved private edit');
    expect(edited).toEqual({ text: 'Unsaved private edit', version: 'original' });
    await page.screenshot({ path: `.runtime/reading-center-${width}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
    expect(await page.evaluate(() => localStorage.getItem('pagenest.reading.v1'))).not.toContain(
      'Private',
    );
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await expect(page.locator('.pn-reading-note-text')).toHaveCount(0);
    await expect(page.locator('textarea')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
test('late private response cannot restore a page after leaving', async ({ page }) => {
  let release;
  const wait = new Promise((r) => {
    release = r;
  });
  await page.route('**/records/my-records?*', async (route) => {
    await wait;
    await route.fulfill({ json: { items: [record], next_cursor: null } }).catch(() => {});
  });
  await fixture(page, 390);
  await page.getByRole('tab', { name: text.notes, exact: true }).click();
  await page.getByRole('button', { name: text.load, exact: true }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  release();
  await page.waitForTimeout(100);
  await expect(page.locator('.pn-reading-note-text')).toHaveCount(0);
});

test('plain permalink REST routes keep query arguments separate', async ({ page }) => {
  await fixture(page, 390);
  await page.evaluate(() => {
    window.PageNestReading.api = location.origin + '/?rest_route=/records/';
  });
  let path, search;
  await page.route('**/?rest_route=*', (route) => {
    const url = new URL(route.request().url());
    path = url.searchParams.get('rest_route');
    search = url.searchParams.get('q');
    return route.fulfill({ json: { items: [record], next_cursor: null } });
  });
  await page.getByRole('tab', { name: text.notes, exact: true }).click();
  await page.locator('.pn-reading-record-filters > summary').click();
  await page.getByLabel(text.q).fill('query with spaces');
  await page.getByRole('button', { name: text.search, exact: true }).click();
  await expect(page.locator('.pn-reading-note-text')).toHaveText(record.text);
  expect(path).toBe('/records/my-records');
  expect(search).toBe('query with spaces');
});

test('authorization loss clears sensitive search and every center', async ({ page }) => {
  await page.route('**/records/my-records?*', (route) =>
    route.fulfill({ json: { items: [record], next_cursor: null } }),
  );
  await page.route('**/records/my-records/validate', (route) =>
    route.fulfill({ status: 403, json: { code: 'denied' } }),
  );
  await fixture(
    page,
    390,
    '<section class="pn-reading"><div data-pn-device></div><div data-pn-records></div></section>',
  );
  for (const tab of await page.getByRole('tab', { name: text.notes, exact: true }).all())
    await tab.click();
  for (const summary of await page.locator('.pn-reading-record-filters > summary').all())
    await summary.click();
  const searches = page.getByLabel(text.q);
  await searches.nth(0).fill('Sensitive medical search');
  await searches.nth(1).fill('Another private search');
  for (const root of await page.locator('.pn-reading').all()) {
    await root.getByRole('button', { name: text.load, exact: true }).click();
  }
  await expect(page.locator('.pn-reading-note-text')).toHaveCount(2);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.pn-reading-note-text')).toHaveCount(0);
  await expect(searches.nth(0)).toHaveValue('');
  await expect(searches.nth(1)).toHaveValue('');
});
test('short reading dialog keeps keyboard focus below its fixed heading', async ({
  page,
}, testInfo) => {
  await page.route('**/records/my-records/validate', (route) =>
    route.fulfill({ json: { valid: true } }),
  );
  await page.route('**/records/my-records?*', (route) =>
    route.fulfill({
      json: {
        items: Array.from({ length: 12 }, (_, index) => ({
          ...record,
          id: index + 11,
          text:
            `Synthetic private record ${index + 1}. ` +
            'Long reading notes for keyboard navigation. '.repeat(4),
        })),
        next_cursor: null,
      },
    }),
  );
  await fixture(
    page,
    390,
    '<button data-pn-open-reading hidden>Open My reading</button><dialog class="pn-reading-dialog" aria-labelledby="pn-reading-dialog-title"><div class="pn-reading-dialog-toolbar"><h2 id="pn-reading-dialog-title">My reading</h2><button data-pn-close-reading>Close</button></div><section class="pn-reading"><div data-pn-device></div><div data-pn-records></div></section></dialog>',
  );
  await page.setViewportSize({ width: 390, height: 520 });
  if (process.env.PAGENEST_TEST_THEME_ROOT) {
    await page.addStyleTag({
      path: path.join(process.env.PAGENEST_TEST_THEME_ROOT, 'assets/presentation.css'),
    });
    await page.evaluate(() => (document.documentElement.dataset.pagenestColorScheme = 'dark'));
  }
  await page.getByRole('button', { name: 'Open My reading', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: text.notes, exact: true }).click();
  await dialog.getByRole('button', { name: text.load, exact: true }).click();
  await expect(dialog.locator('.pn-reading-record')).toHaveCount(12);
  const lastAction = dialog.locator('.pn-reading-record').last().locator('button:visible').last();
  await lastAction.focus();
  await expect(lastAction).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await expect(dialog.locator('.pn-reading-record')).toHaveCount(12);
  expect(
    await dialog
      .locator('.pn-reading-record')
      .last()
      .evaluate((node) => node.contains(document.activeElement)),
  ).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('reading-short-keyboard.png') });
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Shift+Tab');
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    const position = await dialog.evaluate((node) => {
      const focused = document.activeElement;
      if (
        focused === node ||
        !node.contains(focused) ||
        focused.closest('.pn-reading-dialog-toolbar')
      )
        return null;
      const box = focused.getBoundingClientRect();
      return {
        top: box.top,
        bottom: box.bottom,
        header: node.querySelector('.pn-reading-dialog-toolbar').getBoundingClientRect().bottom,
        limit: node.getBoundingClientRect().bottom,
      };
    });
    if (position) {
      expect(position.top, `focus at reverse step ${index}`).toBeGreaterThanOrEqual(
        position.header - 1,
      );
      if (position.bottom - position.top <= position.limit - position.header) {
        expect(position.bottom).toBeLessThanOrEqual(position.limit + 1);
      }
    }
  }
});

for (const width of [1440, 390]) {
  test(`account reading returns to a visible header entry after outside menu closure at ${width}px`, async ({
    page,
  }) => {
    test.skip(!process.env.PAGENEST_TEST_THEME_ROOT, 'requires the companion theme navigation');
    await fixture(
      page,
      width,
      '<header><button class="pagenest-menu-toggle" aria-expanded="false">Menu</button><nav id="pagenest-nav"><details class="pagenest-account-menu pagenest-dropdown"><summary>My account</summary><div><button data-pn-open-reading hidden>Open My reading</button></div></details></nav></header><dialog class="pn-reading-dialog"><div class="pn-reading-dialog-toolbar"><h2>My reading</h2><button data-pn-close-reading>Close</button></div><section class="pn-reading"><div data-pn-device></div><div data-pn-records></div></section></dialog>',
    );
    await page.addStyleTag({
      content:
        '@media(max-width:1023px){#pagenest-nav{display:none}#pagenest-nav.pagenest-nav-open{display:block}}@media(min-width:1024px){.pagenest-menu-toggle{display:none}}',
    });
    // Newer PageNest versions install menu controls in wp_head before navigation.js.
    const inc = path.join(process.env.PAGENEST_TEST_THEME_ROOT, 'inc.php');
    if (
      fs.existsSync(inc) &&
      fs.readFileSync(inc, 'utf8').includes('function pagenest_initialize_navigation(')
    ) {
      const controls = execFileSync('php', [
        '-r',
        'define("ABSPATH", __DIR__); function is_singular() { return false; } function wp_print_inline_script_tag($script, $attrs) { echo $script; } require $argv[1]; pagenest_initialize_navigation();',
        inc,
      ]);
      await page.addScriptTag({ content: controls.toString() });
    }
    await page.addScriptTag({
      path: path.join(process.env.PAGENEST_TEST_THEME_ROOT, 'assets/navigation.js'),
    });
    const menu = page.locator('.pagenest-menu-toggle');
    if (width < 1024) await menu.click();
    const account = page.locator('.pagenest-account-menu');
    await account.locator('summary').click();
    await page.getByRole('button', { name: 'Open My reading', exact: true }).click();
    await page.getByRole('dialog').getByRole('tab').first().click();
    await page.keyboard.press('Escape');
    const target = width < 1024 ? menu : account.locator('summary');
    await expect(target).toBeVisible();
    await expect(target).toBeFocused();
  });
}

test('reading returns to the WordPress account link when its submenu closes', async ({ page }) => {
  await fixture(
    page,
    1280,
    `<div id="wp-admin-bar-my-account">
      <a class="ab-item" href="/profile">Account</a>
      <div class="ab-sub-wrapper"><button data-pn-open-reading hidden>My reading</button></div>
    </div>
    <dialog class="pn-reading-dialog">
      <div class="pn-reading-dialog-toolbar"><button data-pn-close-reading>Close</button></div>
    </dialog>`,
  );
  const account = page.getByRole('link', { name: 'Account' });
  const opener = page.locator('[data-pn-open-reading]');
  await opener.click();
  await page.locator('[data-pn-close-reading]').click();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.locator('.ab-sub-wrapper').evaluate((menu) => {
    menu.hidden = true;
  });
  await page.locator('[data-pn-close-reading]').click();
  await expect(account).toBeFocused();
});

test('mobile dialog keeps close reachable and returns focus', async ({ page }) => {
  await fixture(
    page,
    390,
    '<button data-pn-open-reading hidden>Open My reading</button><dialog class="pn-reading-dialog" aria-labelledby="pn-reading-dialog-title"><div class="pn-reading-dialog-toolbar"><h2 id="pn-reading-dialog-title">My reading</h2><button data-pn-close-reading>Close</button></div><section class="pn-reading"><div data-pn-device></div><div data-pn-records></div><div style="height:1800px"></div></section></dialog>',
  );
  const opener = page.getByRole('button', { name: 'Open My reading', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'My reading', exact: true });
  await expect(dialog).toBeVisible();
  await dialog.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  const box = await page.getByRole('button', { name: 'Close', exact: true }).boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(900);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(opener).toBeFocused();
  await opener.click();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test('disabling the record service clears sensitive search in all centers', async ({ page }) => {
  await page.route('**/records/my-records?*', (route) =>
    route.fulfill({ status: 503, json: { code: 'comments_disabled' } }),
  );
  await fixture(
    page,
    390,
    '<section class="pn-reading"><div data-pn-device></div><div data-pn-records></div></section>',
  );
  for (const tab of await page.getByRole('tab', { name: text.notes, exact: true }).all())
    await tab.click();
  for (const summary of await page.locator('.pn-reading-record-filters > summary').all())
    await summary.click();
  const searches = page.getByLabel(text.q);
  await searches.nth(0).fill('Sensitive search');
  await searches.nth(1).fill('Another sensitive search');
  await page.getByRole('button', { name: text.search, exact: true }).nth(0).click();
  await expect(searches.nth(0)).toHaveValue('');
  await expect(searches.nth(1)).toHaveValue('');
});

test('reading explanations stay collapsed beside concise privacy hints', async ({ page }) => {
  await fixture(page, 390);
  await expect(page.getByText(text.deviceSummary, { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: text.records, exact: true })).not.toBeVisible();
  await expect(page.getByText(text.deviceHelp, { exact: true })).not.toBeVisible();
  await expect(page.getByText(text.privateHelp, { exact: true })).not.toBeVisible();
  const help = page.locator('.pn-reading-help');
  await expect(help).toHaveCount(2);
  await help.first().locator('summary').click();
  await expect(page.getByText(text.deviceHelp, { exact: true })).toBeVisible();
  await expect(page.getByLabel(text.consent)).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('pagenest.reading.v1'))).toBeNull();
});

test('tabs request private records only explicitly and discard responses after switching away', async ({
  page,
}) => {
  let requests = 0,
    release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/records/my-records?*', async (route) => {
    requests++;
    await pending;
    await route.fulfill({ json: { items: [record], next_cursor: null } }).catch(() => {});
  });
  await fixture(page, 390);
  const recent = page.getByRole('tab', { name: text.recent, exact: true });
  await recent.focus();
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: text.notes })).toBeFocused();
  await expect(page.getByRole('button', { name: text.load, exact: true })).toBeVisible();
  expect(requests).toBe(0);
  await page.getByRole('button', { name: text.load, exact: true }).click();
  await expect.poll(() => requests).toBe(1);
  await recent.click();
  release();
  await expect(page.locator('.pn-reading-note-text')).toHaveCount(0);
  await page.getByRole('tab', { name: text.notes }).click();
  await expect(page.getByRole('button', { name: text.load, exact: true })).toBeVisible();
  expect(requests).toBe(1);
});

const deviceDialog =
  '<button data-pn-open-reading hidden>Open My reading</button><dialog class="pn-reading-dialog" aria-labelledby="pn-reading-dialog-title"><div class="pn-reading-dialog-toolbar"><h2 id="pn-reading-dialog-title">My reading</h2><button data-pn-close-reading>Close</button></div><section class="pn-reading"><div data-pn-device></div><div data-pn-records></div></section></dialog>';

test('device dialog renders on demand and leaves space beyond the consent label inert', async ({
  page,
}) => {
  await fixture(page, 1440, deviceDialog);
  const inline = page.locator('section.pn-reading').first();
  const dialog = page.locator('.pn-reading-dialog');
  await inline.getByLabel(text.consent).check();
  await expect(inline.getByRole('link')).toBeVisible();
  await expect(page.locator('dialog [data-pn-device] li')).toHaveCount(0);
  await page.locator('[data-pn-open-reading]').click();
  await expect(dialog.getByRole('link')).toBeVisible();
  const panel = await dialog.locator('[data-pn-device]').boundingBox();
  const label = await dialog.locator('.pn-reading-consent').boundingBox();
  await page.mouse.click(panel.x + panel.width - 10, label.y + label.height / 2);
  await expect(dialog.getByLabel(text.consent)).toBeChecked();
  await expect(page.locator('.pn-reading-confirm')).toHaveCount(0);
  await expect(dialog.getByRole('link')).toHaveAttribute('href', /\/article\/1#stable$/);
  const toggle = dialog.getByLabel(text.consent);
  const confirm = page.getByRole('dialog', { name: text.confirmDeviceDisable });
  await toggle.press('Space');
  await expect(confirm.getByRole('button', { name: text.cancel })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toBeChecked();
  await expect(dialog.getByRole('link')).toBeVisible();
  await toggle.click();
  await confirm.getByRole('button', { name: text.disableAndClear }).click();
  await expect(toggle).toBeFocused();
  await expect(toggle).not.toBeChecked();
  await expect(inline.locator('[data-pn-device] a')).toHaveCount(0);
});

test('device dialog keeps the reader on the current article when following its saved heading', async ({
  page,
}) => {
  await fixture(page, 390, deviceDialog);
  await page.route('**/resolve', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 1,
            title: 'Public article',
            url: locationUrl('/reading-center-origin'),
            headings: ['stable'],
          },
        ],
      },
    }),
  );
  await page.locator('[data-pn-open-reading]').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(text.consent).check();
  const link = dialog.getByRole('link', { name: 'Public article', exact: true });
  await expect(link).toBeVisible();
  await link.locator('.pn-reading-kicker').click();
  await expect(page).toHaveURL(/\/reading-center-origin#stable$/);
  await expect(dialog).toBeHidden();
  await expect(page.locator('#stable')).toBeInViewport();
});

test('device dialog keeps the scrolled list in place during a slow keyboard removal', async ({
  page,
}) => {
  await fixture(page, 1440, deviceDialog);
  const dialog = page.getByRole('dialog');
  await page.locator('[data-pn-open-reading]').click();
  await dialog.getByLabel(text.consent).check();
  await expect(dialog.getByRole('link')).toBeVisible();
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/resolve', async (route) => {
    const { ids } = route.request().postDataJSON();
    if (!ids.includes(30)) await pending;
    await route.fulfill({
      json: {
        items: ids.map((id) => ({
          id,
          title: 'Article ' + id,
          url: locationUrl('/article/' + id),
          headings: [],
        })),
      },
    });
  });
  await page.evaluate(() => {
    const items = Array.from({ length: 50 }, (_, i) => ({ id: i + 1, time: 1700000000000 - i }));
    localStorage.setItem('pagenest.reading.v1', JSON.stringify({ enabled: true, items }));
    window.dispatchEvent(new StorageEvent('storage'));
  });
  const action = (id) => dialog.locator('[data-pn-focus="remove-' + id + '"]');
  const scroll = () =>
    dialog.evaluate(
      (node) => new Promise((done) => requestAnimationFrame(() => done(node.scrollTop))),
    );
  await action(30).focus();
  const before = await scroll();
  expect(before).toBeGreaterThan(500);
  const started = page.waitForRequest('**/resolve');
  await page.keyboard.press('Enter');
  await started;
  try {
    await expect(dialog.getByRole('link')).toHaveCount(0);
    expect(await scroll()).toBeCloseTo(before, 0);
  } finally {
    release();
  }
  await expect(action(31)).toBeFocused();
  await expect(action(31)).toBeInViewport();
});

test('the device title filter uses only the checked titles in the open tab', async ({ page }) => {
  await fixture(page, 390, deviceDialog);
  let lookups = 0;
  await page.route('**/resolve', (route) => {
    lookups++;
    const { ids } = route.request().postDataJSON();
    return route.fulfill({
      json: {
        items: ids
          .filter((id) => id !== 8)
          .map((id) => ({
            id,
            title: [2, 4].includes(id) ? 'Grid 图 ' + id : 'Topic ' + id,
            url: locationUrl('/article/' + id),
            headings: ['stable'],
          })),
      },
    });
  });
  await page.evaluate(() => {
    const items = Array.from({ length: 8 }, (_, i) => ({
      id: i + 1,
      time: 1700000000000 - i,
      anchor: 'stable',
      later: i < 5 || i === 7,
    }));
    localStorage.setItem('pagenest.reading.v1', JSON.stringify({ enabled: true, items }));
    window.dispatchEvent(new StorageEvent('storage'));
  });
  const dialog = page.locator('.pn-reading-dialog');
  const input = dialog.getByRole('searchbox', { name: text.filterTitles });
  const visible = dialog.locator('li:visible a');
  await expect(page.locator('.pn-reading-item-title')).toHaveCount(7);
  await expect(page.locator('section.pn-reading').first().getByRole('searchbox')).toHaveCount(1);
  await expect(dialog.locator('.pn-reading-device-filter')).toHaveCount(0);
  await page.locator('[data-pn-open-reading]').click();
  await expect(input).toBeVisible();
  const stored = () => page.evaluate(() => localStorage.getItem('pagenest.reading.v1'));
  const saved = await stored();
  const requests = lookups;
  await input.fill(' 图 ｇＲＩＤ ');
  await expect(visible).toHaveCount(2);
  await expect(visible.first()).toHaveAttribute('href', /\/article\/2#stable$/);
  await expect(dialog.locator('.pn-reading-continue')).toBeHidden();
  await input.fill('zzz');
  await expect(visible).toHaveCount(0);
  await expect(dialog.getByText(text.noMatchingTitles)).toBeVisible();
  await input.press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await expect(visible).toHaveCount(7);
  expect(await stored()).toBe(saved);
  expect(lookups).toBe(requests);
  await input.fill('grid');
  await dialog.locator('[data-pn-focus="remove-2"]').press('Enter');
  await expect(dialog.locator('[data-pn-focus="remove-4"]')).toBeFocused();
  await expect(input).toHaveValue('grid');
  await expect(visible).toHaveCount(1);
  expect(JSON.parse(await stored()).items.map((item) => item.id)).toEqual([1, 3, 4, 5, 6, 7]);
  await dialog.locator('[data-pn-tab=later]').click();
  await expect(visible).toHaveCount(4);
  await expect(input).toHaveCount(0);
  await dialog.locator('[data-pn-tab=recent]').click();
  await expect(input).toHaveValue('');
  await input.fill('grid');
  await page.locator('[data-pn-close-reading]').click();
  await expect(dialog.locator('[data-pn-device-list] > *')).toHaveCount(0);
  await page.locator('[data-pn-open-reading]').click();
  await expect(input).toHaveValue('');
  await expect(visible).toHaveCount(6);
});

async function deviceGuardFixture(page, size = 9, times = []) {
  await fixture(page, 390, deviceDialog);
  const initial = {
    enabled: true,
    items: Array.from({ length: size }, (_, i) => ({
      id: i + 1,
      time: times[i] ?? 1700000000000 - i,
      later: i !== 0 && i !== 4,
      anchor: 'stable',
    })),
  };
  const calls = [];
  await page.route('**/resolve', (route) => {
    const { ids } = route.request().postDataJSON();
    calls.push(ids);
    return route.fulfill({
      json: {
        items: ids.map((id) => ({
          id,
          title: ([2, 4, 8].includes(id) ? 'Grid ' : 'Post ') + id,
          url: '/article/' + id,
          headings: ['stable'],
        })),
      },
    });
  });
  await page.evaluate((initial) => {
    window.PageNestReading.current = null;
    localStorage.setItem('pagenest.reading.v1', JSON.stringify(initial));
    window.dispatchEvent(new StorageEvent('storage'));
  }, initial);
  await page.locator('[data-pn-open-reading]').click();
  const dialog = page.locator('.pn-reading-dialog');
  const view = dialog.locator('[data-pn-device]');
  const undo = view.locator('[data-pn-undo]');
  const prompt = view.locator('.pn-reading-confirm');
  const clear = view.locator('[data-pn-focus=clear]');
  const link = (id) => view.locator('[data-pn-focus="article-' + id + '"]');
  const remove = async (id) => {
    await view.locator('[data-pn-focus="remove-' + id + '"]').click();
    await expect(undo).toBeVisible();
    await expect(view.getByText(text.loading, { exact: true })).toHaveCount(0);
  };
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('pagenest.reading.v1')));
  await expect(link(1)).toBeVisible();
  return { initial, calls, dialog, view, undo, prompt, clear, link, remove, stored };
}

async function batchFixture(page, size = 9) {
  const base = await deviceGuardFixture(page, size);
  const { dialog, view } = base;
  await dialog.locator('[data-pn-tab=later]').click();
  const organize = view.locator('[data-pn-focus=organize]');
  await expect(organize).toBeVisible();
  const picker = view.locator('.pn-reading-batch');
  const all = picker.locator(':scope > label input');
  const boxes = picker.locator('.pn-reading-choices input');
  const move = picker.locator('button').last();
  const choose = async () => {
    await organize.click();
    await all.check();
  };
  return { ...base, organize, picker, all, boxes, move, choose };
}

test('later batch limits selection to verified matches and restores positions, order and focus', async ({
  page,
}) => {
  const { view, calls, stored, initial, link, organize, picker, choose, all, boxes, move, undo } =
    await batchFixture(page);
  const search = view.getByRole('searchbox');
  await search.fill('missing');
  await expect(organize).toBeHidden();
  await search.fill('grid');
  await view.getByRole('combobox', { name: text.deviceKind }).selectOption('chapter');
  const before = calls.length;
  await organize.click();
  await expect(picker).toHaveAccessibleName(text.organizeLater);
  await expect(all).toBeFocused();
  await expect(move).toBeDisabled();
  await expect(boxes).toHaveCount(3);
  await page.keyboard.press('Space');
  await boxes.nth(1).uncheck();
  await expect(all).toHaveJSProperty('indeterminate', true);
  await expect(move).toHaveText('Remove (2)');
  await page.keyboard.press('Escape');
  await expect(organize).toBeFocused();
  expect(await stored()).toEqual(initial);
  await choose();
  expect(calls.length).toBe(before);
  await move.click();
  await expect(undo).toBeFocused();
  expect(calls.slice(before)).toEqual([initial.items.map(({ id }) => id)]);
  expect(await stored()).toEqual({
    enabled: true,
    items: initial.items.map((item) =>
      [2, 4, 8].includes(item.id) ? { ...item, later: false } : item,
    ),
  });
  await expect(organize).toBeHidden();
  await expect(view.locator('.pn-reading-count')).toHaveText('0 / 4');
  await undo.press('Enter');
  await expect(link(2)).toBeFocused();
  await expect(link(2)).toHaveAttribute('href', /#stable$/);
  await expect(search).toHaveValue('grid');
  await expect(view.getByRole('combobox', { name: text.deviceKind })).toHaveValue('chapter');
  expect(await stored()).toEqual(initial);
  expect(calls.length).toBe(before + 2);
});

test('later batch reaches the footer of a long selection by keyboard', async ({ page }) => {
  const { choose, all, boxes, move, undo } = await batchFixture(page, 100);
  await choose();
  await all.focus();
  await page.keyboard.press('End');
  await expect(boxes.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(all).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(move).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(undo).toBeFocused();
  await expect(undo).toHaveAccessibleDescription(text.laterMoved.replace('%s', '98'));
});

test('later batch works below the search threshold and leaves a fresh single undo independent', async ({
  page,
}) => {
  const { view, initial, stored, undo, choose, move, remove, link, organize } = await batchFixture(
    page,
    4,
  );
  await choose();
  await move.click();
  await expect(undo).toBeVisible();
  await expect(organize).toHaveCount(0);
  await expect(view.locator('.pn-reading-empty')).toHaveText(text.empty);
  await undo.click();
  await expect(link(2)).toBeVisible();
  expect(await stored()).toEqual(initial);
  await remove(3);
  await choose();
  await page.keyboard.press('Escape');
  await undo.click();
  await expect(link(3)).toBeVisible();
  expect(await stored()).toEqual(initial);
});

test('later batch retries a failed check and rejects a changed chapter without pruning records', async ({
  page,
}) => {
  const { initial, view, stored, choose, picker, move, undo } = await batchFixture(page);
  await choose();
  await page.route('**/resolve', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await move.click();
  await expect(picker.getByRole('status')).toHaveText(text.deviceLoadError);
  expect(await stored()).toEqual(initial);
  await page.route(
    '**/resolve',
    (route) =>
      route.fulfill({
        json: {
          items: initial.items.map(({ id }) => ({
            id,
            title: ([2, 4, 8].includes(id) ? 'Grid ' : 'Post ') + id,
            headings: id === 2 ? [] : ['stable'],
            url: '/article/' + id,
          })),
        },
      }),
    { times: 1 },
  );
  await move.click();
  await expect(view.getByText(text.laterChanged)).toBeVisible();
  await expect(undo).toHaveCount(0);
  expect(await stored()).toEqual(initial);
});

for (const action of ['move', 'undo']) {
  test('later batch rejects a newly restricted article during ' + action, async ({ page }) => {
    const { initial, view, stored, choose, move, undo } = await batchFixture(page);
    await view.getByRole('searchbox').fill('Grid');
    await choose();
    if (action === 'undo') {
      await move.click();
      await expect(undo).toBeVisible();
    }
    const before = await stored();
    await page.route(
      '**/resolve',
      (route) =>
        route.fulfill({
          json: {
            items: initial.items
              .filter(({ id }) => id !== 8)
              .map(({ id }) => ({
                id,
                title: ([2, 4].includes(id) ? 'Grid ' : 'Post ') + id,
                headings: ['stable'],
                url: '/article/' + id,
              })),
          },
        }),
      { times: 1 },
    );
    await (action === 'undo' ? undo : move).click();
    await expect(view.getByText(text.laterChanged)).toBeVisible();
    await expect(view.locator('a')).toHaveCount(0);
    await expect(undo).toHaveCount(0);
    expect(await stored()).toEqual(before);
  });
  test(
    'later batch ignores a late ' + action + ' after a write before its storage event',
    async ({ page }) => {
      const { view, stored, choose, move, undo } = await batchFixture(page);
      await choose();
      if (action === 'undo') {
        await move.click();
        await expect(undo).toBeVisible();
      }
      const before = await stored();
      await page.evaluate(() => {
        const fetch = window.fetch;
        window.fetch = async (...args) => {
          const response = await fetch(...args);
          return new Promise((resolve) => {
            window.resumeLookup = () => resolve(response);
          });
        };
      });
      await (action === 'undo' ? undo : move).click();
      await page.waitForFunction(() => typeof window.resumeLookup === 'function');
      await page.evaluate((before) => {
        const key = Object.keys(localStorage).find(
          (k) => localStorage[k] === JSON.stringify(before),
        );
        if (!key) throw Error('Missing fixture');
        localStorage.setItem(key, JSON.stringify({ enabled: false, items: [] }));
        window.resumeLookup();
      }, before);
      await expect(
        view.getByText(action === 'undo' ? text.deviceChanged : text.laterChanged),
      ).toBeVisible();
      expect(await stored()).toEqual({ enabled: false, items: [] });
    },
  );
}

test('later batch drops a pending selection and late undo on cancellation or a peer write', async ({
  page,
}) => {
  const peer = await page.context().newPage();
  try {
    await peer.route('**/*', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Peer</title>' }),
    );
    await peer.goto('/later-peer');
    await page.bringToFront();
    const { view, choose, picker, move, undo, stored, initial } = await batchFixture(page);
    const hold = async (control) => {
      await page.evaluate(() => {
        const fetch = window.fetch;
        window.releaseCheck = null;
        window.fetch = async (...args) => {
          window.fetch = fetch;
          const response = await fetch(...args);
          return new Promise((resolve) => {
            window.releaseCheck = () => resolve(response);
          });
        };
      });
      await control.evaluate((button) => {
        button.click();
        button.click();
      });
      await page.waitForFunction(() => typeof window.releaseCheck === 'function');
    };
    await choose();
    await hold(move);
    await picker.locator('button').first().click();
    await page.evaluate(() => window.releaseCheck());
    await expect(picker).toHaveCount(0);
    expect(await stored()).toEqual(initial);
    await choose();
    await move.click();
    await expect(undo).toBeVisible();
    await hold(undo);
    const before = await stored();
    await peer.evaluate((before) => {
      const key = Object.keys(localStorage).find((k) => localStorage[k] === JSON.stringify(before));
      if (!key) throw Error('Missing shared storage');
      localStorage.setItem(key, JSON.stringify({ enabled: true, items: [] }));
    }, before);
    await expect(view.locator('.pn-reading-empty')).toHaveText(text.empty);
    await page.evaluate(() => window.releaseCheck());
    await expect(undo).toHaveCount(0);
    expect(await stored()).toEqual({ enabled: true, items: [] });
  } finally {
    await peer.close();
  }
});

const listedIds = (view) =>
  view
    .locator('li:not([hidden]) a')
    .evaluateAll((links) => links.map((link) => Number(link.dataset.pnFocus.split('-')[1])));

test('device order is stable in both directions, puts undated rows last and keeps the original resume link', async ({
  page,
}) => {
  const recent = Date.UTC(2025, 8, 25);
  const old = Date.UTC(2020, 8, 25);
  const { view, initial, stored, link, calls } = await deviceGuardFixture(page, 7, [
    recent,
    0,
    old,
    recent,
    old,
    0,
    recent - 1,
  ]);
  const order = view.getByRole('combobox', { name: text.deviceOrder });
  const requests = calls.length;
  await expect(order).toHaveValue('newest');
  await expect(link(2)).toContainText(text.noReadingDate);
  await expect(link(3).locator('time')).toContainText('2020');
  await expect(link(3)).toHaveAttribute('href', /#stable$/);
  expect(await listedIds(view)).toEqual([1, 4, 7, 3, 5, 2, 6]);
  await order.selectOption('oldest');
  expect(await listedIds(view)).toEqual([3, 5, 7, 1, 4, 2, 6]);
  await expect(view.locator('.pn-reading-continue a')).toHaveAttribute(
    'data-pn-focus',
    'article-1',
  );
  await order.selectOption('newest');
  expect(await listedIds(view)).toEqual([1, 4, 7, 3, 5, 2, 6]);
  expect(await stored()).toEqual(initial);
  expect(calls).toHaveLength(requests);
});

test('device order follows visible neighbors and repositions single undo without changing the stored index', async ({
  page,
}) => {
  const { view, link, initial, stored, remove, undo, calls } = await deviceGuardFixture(page);
  const search = view.getByRole('searchbox');
  const order = view.getByRole('combobox', { name: text.deviceOrder });
  await search.fill('Grid');
  await order.selectOption('oldest');
  await search.press('Enter');
  await expect(link(8)).toBeFocused();
  await remove(8);
  await expect(view.locator('[data-pn-focus=remove-4]')).toBeFocused();
  const slot = view.locator('li.pn-reading-undo-row');
  const visiblePosition = () =>
    slot.evaluate((row) =>
      Array.from(row.parentElement.querySelectorAll('li:not([hidden])')).indexOf(row),
    );
  expect(await visiblePosition()).toBe(0);
  const requests = calls.length;
  await order.selectOption('newest');
  expect(await visiblePosition()).toBe(2);
  expect(calls).toHaveLength(requests);
  await order.selectOption('oldest');
  await undo.click();
  await expect(link(8)).toBeFocused();
  expect(await listedIds(view)).toEqual([8, 4, 2]);
  expect(await stored()).toEqual(initial);
  await view.getByRole('button', { name: text.resetFilter }).click();
  await expect(order).toHaveValue('oldest');
  expect(await listedIds(view)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
});

test('device order binds the later picker to the sorted matches, including after an empty result and undo', async ({
  page,
}) => {
  const { view, initial, stored, organize, boxes, move, undo, link, dialog, prompt } =
    await batchFixture(page);
  const order = view.getByRole('combobox', { name: text.deviceOrder });
  const search = view.getByRole('searchbox');
  await search.fill('Grid');
  await order.selectOption('oldest');
  await view.getByRole('combobox', { name: text.deviceKind }).selectOption('chapter');
  await organize.click();
  await expect(view.locator('.pn-reading-choices label')).toHaveText([
    'Grid 8',
    'Grid 4',
    'Grid 2',
  ]);
  await boxes.first().check();
  await move.click();
  await expect(undo).toBeVisible();
  expect(await stored()).toEqual({
    ...initial,
    items: initial.items.map((item) => (item.id === 8 ? { ...item, later: false } : item)),
  });
  await expect(order).toHaveValue('oldest');
  expect(await listedIds(view)).toEqual([4, 2]);
  await search.fill('missing');
  await expect(organize).toBeHidden();
  await expect(view.getByText(text.noDeviceMatches)).toBeVisible();
  await search.fill('Grid');
  await undo.click();
  await expect(link(8)).toBeFocused();
  await view.getByLabel(text.consent).click();
  await expect(prompt).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(order).toHaveValue('oldest');
  expect(await listedIds(view)).toEqual([8, 4, 2]);
  expect(await stored()).toEqual(initial);
  await dialog.locator('[data-pn-tab=recent]').click();
  await expect(order).toHaveValue('newest');
});

test('device order survives undo after moving the entire short list and resets on disable', async ({
  page,
}) => {
  const { view, choose, move, undo, initial, stored, prompt } = await batchFixture(page, 4);
  const order = view.locator('[data-pn-focus=order]');
  await order.selectOption('oldest');
  await choose();
  await move.click();
  await expect(undo).toBeVisible();
  await expect(order).toHaveCount(0);
  await undo.click();
  await expect(order).toHaveValue('oldest');
  expect(await listedIds(view)).toEqual([4, 3, 2]);
  expect(await stored()).toEqual(initial);
  await view.getByLabel(text.consent).click();
  await prompt.getByRole('button', { name: text.disableAndClear }).click();
  await expect(order).toHaveCount(0);
  expect(await stored()).toEqual({ enabled: false, items: [] });
});

test('device order keeps focus in the shortcode when close arrives after the next interaction', async ({
  page,
}) => {
  const { dialog } = await deviceGuardFixture(page, 8);
  const focused = await dialog.evaluate(async (el) => {
    const order = document.querySelector('body > section.pn-reading [data-pn-focus=order]');
    const closed = new Promise((resolve) => el.addEventListener('close', resolve, { once: true }));
    el.close();
    order.focus();
    const before = document.activeElement === order;
    await closed;
    return { before, after: document.activeElement === order };
  });
  expect(focused).toEqual({ before: true, after: true });
});

test('device order stays local to the active panel and is available below the search threshold', async ({
  page,
}) => {
  const { view, dialog, stored, initial, calls } = await deviceGuardFixture(page, 3);
  const inline = page.locator('body > section.pn-reading [data-pn-device]');
  const order = view.locator('[data-pn-focus=order]');
  await expect(view.getByRole('searchbox')).toHaveCount(0);
  const before = calls.length;
  await order.selectOption('oldest');
  expect(await listedIds(view)).toEqual([3, 2, 1]);
  expect(await listedIds(inline)).toEqual([1, 2, 3]);
  await dialog.locator('[data-pn-close-reading]').click();
  await inline.locator('[data-pn-focus=order]').selectOption('oldest');
  expect(calls).toHaveLength(before);
  await page.locator('[data-pn-open-reading]').click();
  await expect(order).toHaveValue('newest');
  expect(await listedIds(inline)).toEqual([3, 2, 1]);
  expect(await stored()).toEqual(initial);
  expect(calls).toHaveLength(before + 1);
});

test('device search combines later status and verified chapter choices with the title locally', async ({
  page,
}) => {
  const { view, stored, initial, calls, link, dialog } = await deviceGuardFixture(page);
  initial.items[3].anchor = 'deleted-section';
  initial.items[7].anchor = '';
  await page.evaluate((value) => {
    localStorage.setItem('pagenest.reading.v1', JSON.stringify(value));
    window.dispatchEvent(new StorageEvent('storage'));
  }, initial);
  await expect(link(4)).toHaveAttribute('href', /\/article\/4$/);
  const search = view.getByRole('searchbox');
  const kind = view.getByRole('combobox', { name: text.deviceKind });
  const count = view.locator('.pn-reading-device-filter [role=status]');
  const visible = view.locator('li:visible a');
  const requests = calls.length;
  await expect(count).toHaveText('Total 9');
  await expect(kind.locator('option')).toHaveCount(5);
  await search.fill('gＲid');
  await kind.selectOption('chapter');
  await expect(count).toHaveText('1 / 9');
  await search.press('Enter');
  await expect(link(2)).toBeFocused();
  await link(2).press('Home');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('gＲid');
  await kind.selectOption('start');
  await expect(visible).toHaveCount(2);
  await expect(link(4)).toBeVisible();
  await expect(link(8)).toBeVisible();
  await kind.selectOption('later');
  await expect(count).toHaveText('3 / 9');
  await kind.selectOption('other');
  await expect(count).toHaveText('0 / 9');
  await expect(view.getByText(text.noDeviceMatches)).toBeVisible();
  await search.press('Enter');
  await expect(search).toBeFocused();
  await view.getByRole('button', { name: text.resetFilter }).click();
  await expect(search).toBeFocused();
  await expect(kind).toHaveValue('');
  await expect(visible).toHaveCount(9);
  expect(await stored()).toEqual(initial);
  expect(calls).toHaveLength(requests);
  await dialog.locator('[data-pn-tab=later]').click();
  await expect(kind.locator('option')).toHaveCount(3);
  await expect(count).toHaveText('Total 7');
  await kind.selectOption('chapter');
  await search.press('Escape');
  await expect(kind).toHaveValue('');
  await expect(dialog).toBeVisible();
});

test('device search returns from a long list and follows the visible neighbor through remove and undo', async ({
  page,
}) => {
  const { view, dialog, initial, stored, undo, link, remove } = await deviceGuardFixture(page, 100);
  const search = view.getByRole('searchbox');
  const kind = view.getByRole('combobox', { name: text.deviceKind });
  const jump = dialog.getByRole('button', { name: text.findDevice, exact: true });
  await expect(jump).toBeHidden();
  await link(94).focus();
  await expect(jump).toBeVisible();
  await jump.click();
  await expect(search).toBeFocused();
  await expect(jump).toBeHidden();
  await kind.selectOption('other');
  await search.fill('post');
  await remove(1);
  await expect(view.locator('[data-pn-focus=remove-5]')).toBeFocused();
  await expect(kind).toHaveValue('other');
  await expect(search).toHaveValue('post');
  await undo.click();
  await expect(link(1)).toBeFocused();
  await expect(kind).toHaveValue('other');
  await expect(search).toHaveValue('post');
  expect(await stored()).toEqual(initial);
  await dialog.locator('[data-pn-close-reading]').click();
  await expect(dialog.locator('.pn-reading-find')).toHaveCount(0);
  await page.locator('[data-pn-open-reading]').click();
  await expect(search).toHaveValue('');
  await expect(kind).toHaveValue('');
});

test('device search survives a removal below the threshold only for this panel', async ({
  page,
}) => {
  const { view, dialog, link, undo, remove } = await deviceGuardFixture(page, 6);
  const kind = view.getByRole('combobox', { name: text.deviceKind });
  const search = view.getByRole('searchbox');
  await kind.selectOption('later');
  await search.fill('Grid 2');
  await remove(2);
  await expect(search).toHaveValue('Grid 2');
  await expect(kind).toHaveValue('later');
  await expect(view.locator('li:visible a')).toHaveCount(0);
  await expect(undo).toBeVisible();
  await undo.click();
  await expect(link(2)).toBeFocused();
  await expect(kind).toHaveValue('later');
  await expect(search).toHaveValue('Grid 2');
  await remove(2);
  await dialog.locator('[data-pn-close-reading]').click();
  await page.locator('[data-pn-open-reading]').click();
  await expect(view.locator('li:visible a')).toHaveCount(5);
  await expect(search).toHaveCount(0);
  await expect(kind).toHaveCount(0);
});

test('device search in an eight-item shortcode stays independent from the dialog', async ({
  page,
}) => {
  const { dialog, view, calls, initial, stored, link, undo, remove } = await deviceGuardFixture(
    page,
    8,
  );
  const inline = page.locator('body > section.pn-reading [data-pn-device]');
  const query = inline.locator('input[type=search]');
  const kind = inline.locator('[data-pn-focus=kind]');
  const input = view.getByRole('searchbox');
  const type = view.getByRole('combobox', { name: text.deviceKind });
  const close = page.locator('[data-pn-close-reading]');
  const opener = page.locator('[data-pn-open-reading]');
  await close.click();
  await expect(view.locator('.pn-reading-device-filter')).toHaveCount(0);
  const at = calls.length;
  await kind.selectOption('later');
  await query.fill('Grid');
  await query.press('Enter');
  await expect(inline.locator('[data-pn-focus=article-2]')).toBeFocused();
  await expect(inline.locator('.pn-reading-count')).toHaveText('3 / 8');
  await expect(inline.locator('.pn-reading-find')).toHaveCount(0);
  expect(calls).toHaveLength(at);
  await opener.click();
  await expect(input).toHaveValue('');
  await expect(type).toHaveValue('');
  await expect(query).toHaveValue('Grid');
  await expect(kind).toHaveValue('later');
  expect(calls).toHaveLength(at + 1);
  await type.selectOption('other');
  await input.fill('Post');
  await remove(1);
  await expect(view.locator('[data-pn-focus=remove-5]')).toBeFocused();
  await expect(input).toHaveValue('Post');
  await expect(type).toHaveValue('other');
  await expect(query).toHaveValue('Grid');
  await expect(kind).toHaveValue('later');
  await expect(inline.locator('.pn-reading-count')).toHaveText('3 / 7');
  await expect(inline.locator('[data-pn-undo]')).toHaveCount(0);
  expect(calls).toHaveLength(at + 2);
  await undo.click();
  await expect(link(1)).toBeFocused();
  await expect(inline.locator('.pn-reading-count')).toHaveText('3 / 8');
  expect(calls).toHaveLength(at + 3);
  await close.click();
  await expect(opener).toBeFocused();
  await expect(query).toHaveValue('Grid');
  await inline.locator('[data-pn-focus=remove-2]').press('Enter');
  await expect(inline.locator('[data-pn-focus=remove-4]')).toBeFocused();
  await expect(inline.locator('.pn-reading-count')).toHaveText('2 / 7');
  await expect(view.locator('li')).toHaveCount(0);
  await inline.locator('[data-pn-undo]').click();
  await expect(inline.locator('[data-pn-focus=article-2]')).toBeFocused();
  expect(await stored()).toEqual(initial);
  expect(calls).toHaveLength(at + 5);
  await inline.getByRole('button', { name: text.resetFilter }).click();
  await expect(query).toHaveValue('');
  await expect(kind).toHaveValue('');
  await expect(inline.locator('.pn-reading-count')).toHaveText('Total 8');
});

test('device guard counts all records, keeps the filter on cancel and clears only after confirmation', async ({
  page,
}) => {
  const { dialog, view, stored, remove, clear, undo, prompt, calls } =
    await deviceGuardFixture(page);
  await dialog.locator('[data-pn-tab=later]').click();
  const input = view.getByRole('searchbox');
  await input.fill('grid');
  await remove(2);
  await input.fill('no match');
  await expect(view.getByText(text.noMatchingTitles)).toBeVisible();
  const remaining = await stored();
  const checked = calls.length;
  await view.locator('.pn-reading-management summary').click();
  await clear.press('Enter');
  await expect(prompt).toContainText('all 8');
  await expect(prompt.getByText(text.cancel)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(clear).toBeFocused();
  await clear.click();
  await prompt.getByText(text.cancel).click();
  await expect(clear).toBeFocused();
  await expect(input).toHaveValue('no match');
  await expect(undo).toBeVisible();
  expect(await stored()).toEqual(remaining);
  expect(calls).toHaveLength(checked);
  await clear.click();
  await prompt.getByText(text.clear).click();
  await expect(undo).toHaveCount(0);
  await expect(clear).toBeFocused();
  await expect(view.getByLabel(text.consent)).toBeChecked();
  expect(await stored()).toEqual({ enabled: true, items: [] });
});

test('device guard restores the last removal at its full-list index and preserves metadata and filter', async ({
  page,
}) => {
  const { dialog, view, stored, remove, undo, link, initial, calls } = await deviceGuardFixture(
    page,
    100,
  );
  await dialog.locator('[data-pn-tab=later]').click();
  const input = view.getByRole('searchbox');
  await input.fill('grid');
  await remove(2);
  await remove(4);
  const expected = initial.items.filter((item) => item.id !== 2);
  const lookups = calls.length;
  await undo.press('Enter');
  await expect(link(4)).toBeFocused();
  await expect(link(4)).toHaveAttribute('href', /\/article\/4#stable$/);
  await expect(link(2)).toHaveCount(0);
  await expect(input).toHaveValue('grid');
  await expect(undo).toHaveCount(0);
  expect(calls).toHaveLength(lookups + 1);
  expect(calls.at(-1)).toEqual(expected.map((item) => item.id));
  expect(await stored()).toEqual({ enabled: true, items: expected });
});

test('device guard declines a stale clear when another write precedes its storage event', async ({
  page,
}) => {
  const { view, clear, prompt, stored } = await deviceGuardFixture(page);
  await view.locator('.pn-reading-management summary').click();
  await clear.click();
  const newer = { enabled: true, items: [{ id: 11, time: 1, later: true, anchor: 'stable' }] };
  await page.evaluate(
    (value) => localStorage.setItem('pagenest.reading.v1', JSON.stringify(value)),
    newer,
  );
  await prompt.getByText(text.clear).click();
  await expect(view.getByText(text.deviceChanged)).toBeVisible();
  expect(await stored()).toEqual(newer);
});

test('device guard retries a failed check, but never restores a newly restricted article', async ({
  page,
}) => {
  const { view, undo, remove, stored } = await deviceGuardFixture(page, 1);
  await remove(1);
  await page.route('**/resolve', (route) => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await undo.click();
  await expect(view.getByText(text.undoCheckFailed)).toBeVisible();
  expect(await stored()).toEqual({ enabled: true, items: [] });
  await page.route('**/resolve', (route) => route.fulfill({ json: { items: [] } }), { times: 1 });
  await undo.click();
  await expect(view.getByText(text.deviceRestricted)).toBeVisible();
  await expect(undo).toHaveCount(0);
  expect(await stored()).toEqual({ enabled: true, items: [] });
});

test('device guard fails closed when the storage write during undo fails', async ({ page }) => {
  const { view, remove, undo, stored } = await deviceGuardFixture(page, 1);
  await remove(1);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('simulated write failure');
    };
  });
  await undo.click();
  await expect(view.getByLabel(text.consent)).toBeDisabled();
  await expect(view).toContainText(text.unavailable);
  await expect(undo).toHaveCount(0);
  await expect(view.getByRole('link')).toHaveCount(0);
  expect(await stored()).toEqual({ enabled: true, items: [] });
});

for (const change of [
  'close',
  'hide',
  'leave tab',
  'auth loss',
  'disable',
  'clear',
  'another removal',
  'storage event',
  'change before storage event',
  'write in another tab',
]) {
  test('device guard ignores a late undo after ' + change, async ({ page }) => {
    let peer;
    if (change === 'write in another tab') {
      peer = await page.context().newPage();
      await peer.route('**/*', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Peer</title>' }),
      );
      await peer.goto('/guard-peer');
      await page.bringToFront();
    }
    const { view, dialog, prompt, clear, undo, remove, stored } = await deviceGuardFixture(page);
    await remove(2);
    // Return an eligible article even after abort to exercise the generation guard.
    await page.evaluate(() => {
      const fetch = window.fetch;
      window.undoChecks = 0;
      window.fetch = (url, init) => {
        if (!String(url).endsWith('/resolve') || !JSON.parse(init.body).ids.includes(2))
          return fetch(url, init);
        window.undoChecks++;
        const response = {
          items: JSON.parse(init.body).ids.map((id) => ({
            id,
            title: 'Late ' + id,
            url: '/article/' + id,
            headings: ['stable'],
          })),
        };
        return new Promise((resolve) => {
          window.releaseUndo = () => resolve(new Response(JSON.stringify(response)));
        });
      };
    });
    const before = await stored();
    await undo.evaluate((el) => {
      el.click();
      el.click();
    });
    expect(await page.evaluate(() => window.undoChecks)).toBe(1);
    expect(await stored()).toEqual(before);
    if (change === 'close') await dialog.locator('[data-pn-close-reading]').click();
    if (change === 'hide') await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    if (change === 'leave tab') await dialog.locator('[data-pn-tab=later]').click();
    if (change === 'auth loss')
      await page.evaluate(() => document.dispatchEvent(new Event('pagenest-pc-auth-change')));
    if (change === 'disable') {
      await view.getByLabel(text.consent).click();
      await prompt.getByText(text.disableAndClear).click();
    }
    if (change === 'clear') {
      await view.locator('.pn-reading-management summary').click();
      await clear.click();
      await prompt.getByText(text.clear).click();
    }
    if (change === 'another removal') await remove(4);
    if (peer) {
      await peer.evaluate(() =>
        localStorage.setItem('pagenest.reading.v1', JSON.stringify({ enabled: true, items: [] })),
      );
      await expect(undo).toHaveCount(0);
      expect(await stored()).toEqual({ enabled: true, items: [] });
      await peer.close();
    }
    if (change === 'storage event')
      await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage')));
    if (change === 'change before storage event')
      await page.evaluate(() =>
        localStorage.setItem(
          'pagenest.reading.v1',
          JSON.stringify({ enabled: true, items: [{ id: 12, time: 3, later: false, anchor: '' }] }),
        ),
      );
    const expected = await stored();
    await page.evaluate(async () => {
      window.releaseUndo();
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(await stored()).toEqual(expected);
    await expect(page.getByText('Late 2', { exact: true })).toHaveCount(0);
    if (change !== 'another removal') await expect(undo).toHaveCount(0);
  });
}

test('device controls retain focus and provide consent and removal feedback', async ({ page }) => {
  await fixture(page, 390);
  await page.getByLabel(text.consent).check();
  await expect(page.getByLabel(text.consent)).toBeFocused();
  await expect(page.getByRole('status').filter({ hasText: text.deviceEnabled })).toBeVisible();
  await expect(page.locator('.pn-reading-device-items a')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove: Public article', exact: true }).click();
  await expect(page.getByLabel(text.consent)).toBeFocused();
  await expect(page.locator('.pn-reading-device-items a')).toHaveCount(0);
  await page.getByLabel(text.consent).uncheck();
  await expect(page.getByLabel(text.consent)).toBeFocused();
  await expect(page.getByRole('status').filter({ hasText: text.deviceDisabled })).toBeVisible();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('pagenest.reading.v1'))),
  ).toEqual({ enabled: false, items: [] });
});

test('device refresh keeps keyboard order and follows the nearest visible removal', async ({
  page,
}) => {
  await fixture(page, 390);
  await page.route('**/resolve', (route) =>
    route.fulfill({
      json: {
        items: [2, 3, 4, 5].map((id) => ({
          id,
          title: 'Article ' + id,
          url: locationUrl('/article/' + id),
          headings: [],
        })),
      },
    }),
  );
  await page.evaluate(() => {
    const items = [2, 3, 4, 5].map((id) => ({ id, time: 1700000000000 - id, later: id !== 4 }));
    localStorage.setItem('pagenest.reading.v1', JSON.stringify({ enabled: true, items }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'pagenest.reading.v1' }));
  });
  await page.getByRole('tab', { name: text.later, exact: true }).click();
  const remove = (id) => page.getByRole('button', { name: 'Remove record: Article ' + id });
  await expect(remove(5)).toBeVisible();
  await page.getByLabel(text.consent).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: text.deviceOrder })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: text.organizeLater })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Article 2' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(remove(2)).toBeFocused();
  await remove(3).click();
  await expect(remove(5)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(remove(2)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel(text.consent)).toBeFocused();
  await page.getByRole('tab', { name: text.recent, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Remove: Article 4' })).toBeVisible();
});

test('device refresh respects focus changes while a lookup is pending and after retry', async ({
  page,
}) => {
  await fixture(page, 390);
  const toggle = page.getByLabel(text.consent);
  await toggle.check();
  const link = page.getByRole('link', { name: 'Public article' });
  await link.focus();
  const refresh = () => page.evaluate(() => window.dispatchEvent(new StorageEvent('storage')));
  await refresh();
  await expect(link).toBeFocused();
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(
    '**/resolve',
    async (route) => {
      await wait;
      await route.fulfill({ status: 503, json: {} });
    },
    { times: 1 },
  );
  await refresh();
  await toggle.focus();
  release();
  const retry = page.getByRole('button', { name: text.retry, exact: true });
  await expect(retry).toBeVisible();
  await expect(toggle).toBeFocused();
  await retry.click();
  await expect(link).toBeFocused();

  // A second refresh must preserve the target even if the first lookup fails later.
  let finishFirst;
  const first = new Promise((resolve) => {
    finishFirst = resolve;
  });
  await page.route(
    '**/resolve',
    async (route) => {
      await first;
      await route.fulfill({ status: 503, json: {} });
    },
    { times: 1 },
  );
  const started = page.waitForRequest('**/resolve');
  await refresh();
  await started;
  await refresh();
  await expect(link).toBeFocused();
  const failed = page.waitForResponse((response) => response.status() === 503);
  finishFirst();
  await failed;
  await expect(link).toBeFocused();
  await expect(retry).toHaveCount(0);
});

test('damaged dates are removed and multiple centers initialize with one public resolve', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'pagenest.reading.v1',
      JSON.stringify({ enabled: true, items: [{ id: 99, time: 1e100, later: true, anchor: '' }] }),
    ),
  );
  let requests = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/resolve')) requests++;
  });
  await fixture(
    page,
    390,
    '<section class="pn-reading"><div data-pn-device></div><div data-pn-records></div></section>',
  );
  await expect(page.locator('.pn-reading-device-items a')).toHaveCount(2);
  expect(requests).toBe(1);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('pagenest.reading.v1')));
  expect(stored.items.map((item) => item.id)).toEqual([1]);
  const ids = await page
    .locator('[role=tab], [role=tabpanel]')
    .evaluateAll((nodes) => nodes.map((node) => node.id));
  expect(new Set(ids).size).toBe(ids.length);
});

test('card-local failures preserve edits and restore the matching action on cancel', async ({
  page,
}) => {
  await page.route('**/records/my-records?*', (route) =>
    route.fulfill({
      json: {
        items: Array.from({ length: 10 }, (_, index) => ({ ...record, id: index + 1 })),
        next_cursor: null,
      },
    }),
  );
  await page.route('**/records/notes/10', (route) =>
    route.fulfill({ status: 409, json: { code: 'version_conflict' } }),
  );
  await page.route('**/records/blocks?*', (route) =>
    route.fulfill({ status: 500, json: { code: 'unavailable' } }),
  );
  await fixture(page, 390);
  await page.getByRole('tab', { name: text.notes, exact: true }).click();
  await page.getByRole('button', { name: text.load, exact: true }).click();
  const card = page.locator('.pn-reading-record').last();
  await card.getByRole('button', { name: text.edit, exact: true }).click();
  await card.getByRole('textbox').fill('Keep this private edit');
  await card.getByRole('button', { name: text.save, exact: true }).click();
  const message = card.getByRole('status').filter({ hasText: text.conflict });
  await expect(message).toBeInViewport();
  await expect(card.getByRole('textbox')).toHaveValue('Keep this private edit');
  await expect(card.getByRole('textbox')).toBeFocused();
  await card.getByRole('button', { name: text.cancel, exact: true }).click();
  await expect(card.getByRole('button', { name: text.edit, exact: true })).toBeFocused();
  await card.getByRole('button', { name: text.relink, exact: true }).click();
  await expect(card.getByRole('status').filter({ hasText: text.error })).toBeVisible();
  await card.getByRole('button', { name: text.cancel, exact: true }).click();
  await expect(card.getByRole('button', { name: text.relink, exact: true })).toBeFocused();
  page.once('dialog', (dialog) => dialog.accept());
  await card.getByRole('button', { name: text.delete, exact: true }).click();
  await expect(card.getByRole('status').filter({ hasText: text.conflict })).toBeInViewport();
  await expect(card.getByRole('button', { name: text.delete, exact: true })).toBeFocused();
});

for (const scenario of ['cancel', 'leave', 'move focus']) {
  test(`pending private edit cannot undo ${scenario}`, async ({ page }) => {
    let release;
    let started = false;
    let reads = 0;
    const pending = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/records/my-records?*', (route) => {
      reads++;
      return route.fulfill({ json: { items: [record], next_cursor: null } });
    });
    await page.route('**/records/notes/11', async (route) => {
      started = true;
      await pending;
      await route
        .fulfill({
          status: scenario === 'cancel' ? 200 : 409,
          json: scenario === 'cancel' ? {} : { code: 'version_conflict' },
        })
        .catch(() => {});
    });
    await fixture(page, 390);
    await page.getByRole('tab', { name: text.notes, exact: true }).click();
    await page.getByRole('button', { name: text.load, exact: true }).click();
    const card = page.locator('.pn-reading-record');
    await card.getByRole('button', { name: text.edit, exact: true }).click();
    await card.getByRole('textbox').fill('Pending private edit');
    await card.getByRole('button', { name: text.save, exact: true }).click();
    await expect.poll(() => started).toBe(true);
    if (scenario === 'cancel')
      await card.getByRole('button', { name: text.cancel, exact: true }).click();
    else if (scenario === 'leave')
      await page.getByRole('tab', { name: text.recent, exact: true }).click();
    else await page.getByRole('button', { name: text.refresh, exact: true }).focus();
    release();
    if (scenario === 'move focus') {
      await expect(card.getByRole('status').filter({ hasText: text.conflict })).toBeVisible();
      await expect(page.getByRole('button', { name: text.refresh, exact: true })).toBeFocused();
      await expect(card.getByRole('textbox')).toHaveValue('Pending private edit');
    } else {
      await page.waitForTimeout(100);
      await expect(page.getByRole('textbox', { name: text.edit, exact: true })).toHaveCount(0);
      expect(reads).toBe(1);
      if (scenario === 'cancel')
        await expect(card.getByRole('button', { name: text.edit, exact: true })).toBeFocused();
      else {
        await expect(card).toHaveCount(0);
        await expect(page.getByRole('tab', { name: text.recent, exact: true })).toBeFocused();
      }
    }
  });
}

test('a delayed delete failure leaves a newly focused editor alone', async ({ page }) => {
  let release;
  let started = false;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/records/my-records?*', (route) =>
    route.fulfill({ json: { items: [record], next_cursor: null } }),
  );
  await page.route('**/records/notes/11', async (route) => {
    started = true;
    await pending;
    await route.fulfill({ status: 409, json: { code: 'version_conflict' } });
  });
  await fixture(page, 390);
  await page.getByRole('tab', { name: text.notes, exact: true }).click();
  await page.getByRole('button', { name: text.load, exact: true }).click();
  const card = page.locator('.pn-reading-record');
  page.once('dialog', (dialog) => dialog.accept());
  await card.getByRole('button', { name: text.delete, exact: true }).click();
  await expect.poll(() => started).toBe(true);
  await card.getByRole('button', { name: text.edit, exact: true }).click();
  release();
  await expect(card.getByRole('status').filter({ hasText: text.conflict })).toBeVisible();
  await expect(card.getByRole('textbox')).toBeFocused();
});

test('device list retries public IDs without requesting private records or losing keyboard focus', async ({
  page,
}) => {
  let requests = 0;
  let privateRequests = 0;
  const ids = [];
  await fixture(page, 390);
  await page.route('**/records/**', (route) => {
    privateRequests++;
    return route.fulfill({ json: { items: [], next_cursor: null } });
  });
  await page.route('**/resolve', (route) => {
    requests++;
    ids.push(route.request().postDataJSON().ids);
    return requests < 3
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({
          json: {
            items: [
              {
                id: 1,
                title: 'Public article',
                url: locationUrl('/article/1'),
                headings: ['stable'],
              },
            ],
          },
        });
  });
  await page.getByLabel(text.consent).check();
  const view = page.locator('[data-pn-device]');
  await expect(view.getByRole('status').filter({ hasText: text.deviceLoadError })).toBeVisible();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('pagenest.reading.v1')).items.map((item) => item.id),
    ),
  ).toEqual([1]);
  await view.getByRole('button', { name: text.retry, exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => requests).toBe(2);
  await expect(view.getByRole('button', { name: text.retry, exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(view.getByRole('link', { name: 'Public article', exact: true })).toBeFocused();
  expect(ids).toEqual([[1], [1], [1]]);
  expect(privateRequests).toBe(0);
});

for (const action of ['disable', 'move focus']) {
  test(`a pending device retry respects ${action}`, async ({ page }) => {
    let requests = 0;
    let release;
    const pending = new Promise((resolve) => {
      release = resolve;
    });
    await fixture(page, 390);
    await page.route('**/resolve', async (route) => {
      if (++requests === 1) return route.fulfill({ status: 503, json: {} });
      await pending;
      await route.fulfill({
        json: {
          items: [
            {
              id: 1,
              title: 'Public article',
              url: locationUrl('/article/1'),
              headings: ['stable'],
            },
          ],
        },
      });
    });
    await page.getByLabel(text.consent).check();
    await page.getByRole('button', { name: text.retry, exact: true }).click();
    await expect.poll(() => requests).toBe(2);
    if (action === 'disable') {
      await page.getByLabel(text.consent).click();
      await page.getByRole('button', { name: text.disableAndClear }).click();
    } else await page.getByRole('tab', { name: text.recent, exact: true }).focus();
    release();
    if (action === 'disable') {
      await page.waitForTimeout(100);
      await expect(page.getByLabel(text.consent)).not.toBeChecked();
      await expect(page.getByRole('link', { name: 'Public article', exact: true })).toHaveCount(0);
      expect(
        await page.evaluate(() => JSON.parse(localStorage.getItem('pagenest.reading.v1'))),
      ).toEqual({ enabled: false, items: [] });
    } else {
      await expect(page.getByRole('link', { name: 'Public article', exact: true })).toBeVisible();
      await expect(page.getByRole('tab', { name: text.recent, exact: true })).toBeFocused();
    }
  });
}
test('reading shortcode keeps dialog list spacing and muted hints under real article CSS', async ({
  page,
}) => {
  test.skip(!process.env.PAGENEST_TEST_THEME_ROOT, 'requires the actual theme content stylesheet');
  await page.route('**/reading-style-origin', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }),
  );
  await page.goto('/reading-style-origin');
  const panel =
    '<section class="pn-reading" data-pn-reading><p class="pn-reading-hint">Manual sync and recent records</p><ul class="pn-reading-device-items"><li><div class="pn-reading-item-body"><a href="/article/1">Public article</a><time>Oct 29</time></div></li></ul><details class="pn-reading-help" open><summary>Help</summary><p>Reading remains optional.</p></details></section>';
  await page.setContent(
    `<style>body{font:16px system-ui}${fs.readFileSync(path.join(readingAssets, 'reading-center.css'), 'utf8')}</style><article class="pagenest-article-body" style="--pagenest-reading-size:16px;--pagenest-reading-line-height:1.6">${panel}</article><dialog class="pn-reading-dialog" open>${panel}</dialog>`,
  );
  await page.addStyleTag({
    path: path.join(process.env.PAGENEST_TEST_THEME_ROOT, 'assets/content.css'),
  });
  const measure = (scope) =>
    scope.evaluate((root) => {
      const ul = getComputedStyle(root.querySelector('ul'));
      const li = getComputedStyle(root.querySelector('li'));
      const hint = getComputedStyle(root.querySelector('.pn-reading-hint'));
      const help = getComputedStyle(root.querySelector('.pn-reading-help p'));
      return {
        indent: ul.paddingInlineStart,
        listMargin: ul.marginBottom,
        rowMargin: li.marginTop,
        rowHeight: li.lineHeight,
        hintSize: hint.fontSize,
        hintSpace: hint.marginBottom,
        hintColor: hint.color,
        helpSpace: help.marginBottom,
      };
    });
  const actual = await measure(page.locator('article .pn-reading'));
  expect(actual.indent).toBe('0px');
  expect(actual.hintSize).toBe('14px');
  expect(actual.hintSpace).toBe('12px');
  expect(actual).toEqual(await measure(page.locator('dialog .pn-reading')));
});

function backupNotes(count, length = 40) {
  return Array.from({ length: count }, (_, index) => ({
    uuid: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    document_id: 'synthetic-document',
    text: '中文😀"\\\n'.repeat(length),
    quote: 'braces {}, commas , and brackets []',
    nested: { array: [null, true, { escaped: '\\"' }] },
    visibility: 'public',
  }));
}
async function chooseBackup(page, body) {
  await page.getByRole('tab', { name: text.notes, exact: true }).click();
  await page.getByText(text.backup, { exact: true }).click();
  await page.getByLabel(text.import, { exact: true }).setInputFiles({
    name: 'reading-records.json',
    mimeType: 'application/json',
    buffer: Buffer.from(body),
  });
}
test('complete backup restores 501 records over 5 MB in bounded UTF-8 requests', async ({
  page,
}) => {
  const notes = backupNotes(501, 1500),
    bodies = [];
  const body = JSON.stringify({ exported_at: 'synthetic', notes, schema: 1 }, null, 2);
  expect(Buffer.byteLength(body)).toBeGreaterThan(5000000);
  await page.route('**/records/import', (route) => {
    bodies.push(route.request().postData());
    return route.fulfill({
      json: route
        .request()
        .postDataJSON()
        .notes.map(() => ({ id: 1 })),
    });
  });
  await fixture(page, 390);
  await page.evaluate(() => {
    Blob.prototype.text = () => {
      throw Error('Unbounded file text read');
    };
    const slice = Blob.prototype.slice;
    window.backupSliceSizes = [];
    Blob.prototype.slice = function (start, end, ...args) {
      window.backupSliceSizes.push(end - start);
      return slice.call(this, start, end, ...args);
    };
  });
  await chooseBackup(page, body);
  await expect(page.getByRole('status').last()).toHaveText(
    'Import finished: processed 501 records; 0 failed.',
  );
  expect(bodies.length).toBeGreaterThan(10);
  expect(
    await page.evaluate(() => window.backupSliceSizes.every((size) => size <= 65536)),
  ).toBeTruthy();
  expect(bodies.every((body) => Buffer.byteLength(body) <= 262144)).toBeTruthy();
  expect(bodies.every((body) => JSON.parse(body).notes.length <= 50)).toBeTruthy();
  expect(bodies.flatMap((body) => JSON.parse(body).notes)).toEqual(notes);
  await expect(page.getByLabel(text.import, { exact: true })).toBeEnabled();
  await page.screenshot({ path: '.runtime/reading-backup-390.png', fullPage: true });
});
test('complete validation rejects malformed tail and invalid shell before any writes', async ({
  page,
}) => {
  let writes = 0;
  await page.route('**/records/import', (route) => {
    writes++;
    return route.fulfill({ json: [] });
  });
  await fixture(page, 1440);
  await page.getByRole('tab', { name: text.notes, exact: true }).click();
  await page.getByText(text.backup, { exact: true }).click();
  for (const body of [
    JSON.stringify({ schema: 1, notes: backupNotes(501) }).slice(0, -1),
    JSON.stringify({ schema: 2, notes: backupNotes(501) }),
    '{"schema":1,"notes":[{},]}',
    '{"schema":1,"notes":[\u00a0]}',
    '{"schema":1,"notes":[{}],"notes":[]}',
  ]) {
    await page.getByLabel(text.import, { exact: true }).setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from(body),
    });
    await expect(page.getByRole('status').last()).toHaveText(text.importInvalid);
    await expect(page.getByLabel(text.import, { exact: true })).toBeEnabled();
  }
  await page.getByLabel(text.import, { exact: true }).setInputFiles({
    name: 'oversized.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schema: 1, notes: backupNotes(1, 600000) })),
  });
  await expect(page.getByRole('status').last()).toHaveText(text.importTooLarge);
  expect(writes).toBe(0);
});
test('import reports record failures and can retry an interrupted backup with original UUIDs', async ({
  page,
}) => {
  const notes = backupNotes(101),
    received = [];
  let calls = 0;
  await page.route('**/records/import', (route) => {
    calls++;
    received.push(route.request().postDataJSON().notes);
    if (calls === 2) return route.abort();
    return route.fulfill({
      json: route
        .request()
        .postDataJSON()
        .notes.map((_, i) => (i === 0 ? { error: '章节不存在或不唯一' } : { id: 1 })),
    });
  });
  await fixture(page, 1440);
  const body = JSON.stringify({ schema: 1, notes });
  await chooseBackup(page, body);
  await expect(page.getByRole('status').last()).toContainText(
    'Import stopped: confirmed 50 records; 1 failed.',
  );
  await expect(page.locator('[data-pn-import-failures]')).toContainText('1: 章节不存在或不唯一');
  await expect(page.getByRole('status').last()).toHaveText(
    'Import stopped: confirmed 50 records; 1 failed. Restore the connection and choose the same exported backup to retry.',
  );
  await page.getByLabel(text.import, { exact: true }).setInputFiles({
    name: 'reading-records.json',
    mimeType: 'application/json',
    buffer: Buffer.from(body),
  });
  await expect(page.getByRole('status').last()).toHaveText(
    'Import finished: processed 101 records; 3 failed.',
  );
  expect(received[0]).toEqual(received[2]);
  await page.screenshot({ path: '.runtime/reading-backup-1440.png', fullPage: true });
});
test('page hiding stops remaining backup requests and clears private feedback', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/records/import', async (route) => {
    calls++;
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await route
      .fulfill({
        json: route
          .request()
          .postDataJSON()
          .notes.map(() => ({ id: 1 })),
      })
      .catch(() => {});
  });
  await fixture(page, 390);
  await chooseBackup(page, JSON.stringify({ schema: 1, notes: backupNotes(101) }));
  await expect(page.getByLabel(text.import, { exact: true })).toBeEnabled();
  expect(calls).toBe(1);
  await expect(page.locator('[data-pn-import-failures]')).toBeEmpty();
  await expect(page.getByRole('status').last()).toBeEmpty();
});

test('unreadable backup reports no writes without exposing native file errors', async ({
  page,
}) => {
  let writes = 0;
  await page.route('**/records/import', (route) => {
    writes++;
    return route.fulfill({ json: [] });
  });
  await fixture(page, 390);
  await page.evaluate(() => {
    Blob.prototype.arrayBuffer = async () => {
      throw new DOMException('Failed to read PRIVATE_FRAGMENT', 'NotReadableError');
    };
  });
  await chooseBackup(page, JSON.stringify({ schema: 1, notes: backupNotes(1) }));
  await expect(page.getByRole('status').last()).toHaveText(text.importUnreadable);
  expect(writes).toBe(0);
});
test('Chinese malformed backup feedback directs to complete original without parser text', async ({
  page,
}) => {
  let writes = 0;
  await page.route('**/records/import', (route) => {
    writes++;
    return route.fulfill({ json: [] });
  });
  await fixture(page, 390);
  const message =
    '没有导入任何记录。备份不完整或 JSON 格式不正确，请选择从“我的阅读”导出的完整原备份。';
  await page.evaluate((message) => {
    window.PageNestReading.text.importInvalid = message;
  }, message);
  await chooseBackup(page, '{"schema":1,"notes":[{"text":"PRIVATE_FRAGMENT');
  await expect(page.getByRole('status').last()).toHaveText(message);
  await expect(page.getByRole('status').last()).not.toContainText(
    /PRIVATE_FRAGMENT|SyntaxError|JSON input|重试/,
  );
  expect(writes).toBe(0);
  await page.screenshot({ path: '.runtime/reading-backup-invalid-rc2-390.png', fullPage: true });
});
test('unconfirmed import responses preserve counts without displaying native response errors', async ({
  page,
}) => {
  let mode = 'invalid-json',
    calls = 0;
  await page.route('**/records/import', (route) => {
    calls++;
    if (mode === 'invalid-json')
      return route.fulfill({ body: 'PRIVATE_FRAGMENT', contentType: 'application/json' });
    return route.fulfill({
      json: route
        .request()
        .postDataJSON()
        .notes.map(() => ({})),
    });
  });
  await fixture(page, 1440);
  const body = JSON.stringify({ schema: 1, notes: backupNotes(51) });
  await chooseBackup(page, body);
  const message =
    'Import stopped: confirmed 0 records; 0 failed. Restore the connection and choose the same exported backup to retry.';
  await expect(page.getByRole('status').last()).toHaveText(message);
  expect(calls).toBe(1);
  mode = 'missing-result';
  await page.getByLabel(text.import, { exact: true }).setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(body),
  });
  await expect(page.getByRole('status').last()).toHaveText(message);
  await expect(page.getByRole('status').last()).not.toContainText(
    /PRIVATE_FRAGMENT|SyntaxError|Unexpected|fetch/,
  );
  expect(calls).toBe(2);
});
test('file read failure after a confirmed batch retains counts and uses file recovery guidance', async ({
  page,
}) => {
  let calls = 0;
  await page.route('**/records/import', async (route) => {
    calls++;
    await page.evaluate(() => {
      Blob.prototype.arrayBuffer = async () => {
        throw Error('NotReadableError PRIVATE_FRAGMENT');
      };
    });
    await route.fulfill({
      json: route
        .request()
        .postDataJSON()
        .notes.map(() => ({ id: 1 })),
    });
  });
  await fixture(page, 390);
  await chooseBackup(page, JSON.stringify({ schema: 1, notes: backupNotes(101, 200) }));
  await expect(page.getByRole('status').last()).toHaveText(
    'Import stopped: confirmed 50 records; 0 failed. File unreadable; select the complete original backup.',
  );
  expect(calls).toBe(1);
});
