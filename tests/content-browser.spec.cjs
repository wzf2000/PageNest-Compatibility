const { test, expect } = require('@playwright/test');
for (const width of [390, 1440]) {
  test.describe('synthetic content at ' + width, () => {
    test.use({ viewport: { width, height: 900 } });
    test('resource search, grouping, category and anchors', async ({ page }, testInfo) => {
      await page.goto('/resources.html');
      const initial = width < 768 ? 'Mobile' : 'Desktop';
      const other = width < 768 ? 'Desktop' : 'Mobile';
      const otherWidth = width < 768 ? 1440 : 390;
      const sceneButton = (name) => page.getByRole('button', { name, exact: true });
      const toggle = page.locator('.pagenest-resource-toggle');
      await expect(toggle).toBeHidden();
      await expect(sceneButton(initial)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(2);
      await page.setViewportSize({ width: otherWidth, height: 900 });
      await expect(sceneButton(other)).toHaveAttribute('aria-pressed', 'true');
      await sceneButton('All devices').click();
      await expect(toggle).toBeVisible();
      await toggle.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await toggle.press('Enter');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await page.setViewportSize({ width, height: 900 });
      await expect(sceneButton('All devices')).toHaveAttribute('aria-pressed', 'true');
      await page.reload();
      await expect(sceneButton('All devices')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(3);
      await expect(page.locator('.pagenest-resource-related')).toBeVisible();
      await expect(page.locator('.pagenest-resource-icon svg')).toHaveCount(4);
      await page.getByRole('button', { name: 'Mobile', exact: true }).press('Enter');
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(2);
      await expect(page.locator('[data-resource-slug="result"]')).toBeVisible();
      await page.getByRole('searchbox').fill('hall');
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(1);
      if (width < 768) await page.getByRole('combobox').selectOption('2');
      else await page.locator('[data-category-value="2"]').click();
      await expect(page.locator('.pagenest-resource-empty')).toBeVisible();
      await page.getByRole('searchbox').press('Escape');
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(1);
      await expect(sceneButton('Mobile')).toHaveAttribute('aria-pressed', 'true');
      if (width < 768) await page.getByRole('combobox').selectOption('');
      else await page.locator('[data-category-value=""]').click();
      await page.getByRole('button', { name: 'Desktop', exact: true }).click();
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(2);
      await expect(page.locator('[data-resource-slug="hall"]')).toBeVisible();
      await expect(page.locator('[data-resource-slug="result"]')).toBeHidden();
      await page.getByRole('button', { name: 'Reset filters' }).click();
      await expect(page.getByRole('button', { name: 'All devices' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      const introduction = page.locator('#facility-introduction');
      await expect(introduction).toBeVisible();
      await expect(page.locator('#hidden-introduction')).toBeHidden();
      await page.getByRole('searchbox').fill('festival');
      await expect(toggle).toBeHidden();
      await expect(introduction).toBeHidden();
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(1);
      await page.getByRole('button', { name: 'Reset filters' }).click();
      await expect(page.getByRole('searchbox')).toBeFocused();
      await expect(introduction).toBeVisible();
      await expect(page.locator('#hidden-introduction')).toBeHidden();
      if (width < 768) await page.getByRole('combobox').selectOption('2');
      else await page.locator('[data-category-value="2"]').click();
      await expect(introduction).toBeHidden();
      if (width < 768) await page.getByRole('combobox').selectOption('0');
      else await page.locator('[data-category-value="0"]').click();
      await expect(introduction).toBeVisible();
      if (width < 768) await page.getByRole('combobox').selectOption('2');
      else await page.locator('[data-category-value="2"]').click();
      await expect(page.locator('.pagenest-resource-card:visible')).toHaveCount(1);
      await page.goto('/resources.html#results');
      await expect(page.locator('#results')).toBeVisible();
      await expect(page.locator('[data-resource-slug="result"]')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Collapse related entries' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      await page.screenshot({ path: testInfo.outputPath('fixture-directory-' + width + '.png') });
      await page.getByRole('searchbox').fill('no matching input');
      await expect(page.locator('.pagenest-resource-empty')).toBeVisible();
      await page.getByRole('searchbox').press('Escape');
      await expect(page.getByRole('searchbox')).toHaveValue('');
      await expect(page.locator('.pagenest-resource-empty')).toBeHidden();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    });
    test('ranked cards lead the directory and retain their original links', async ({ page }) => {
      await page.goto('/resources-curated.html');
      const panel = page.locator('.pagenest-resource-controls');
      const featured = page.locator('.pagenest-resource-featured');
      const picks = featured.locator('.pagenest-resource-card-title');
      await expect(panel).toBeHidden();
      await expect(featured.locator('.pagenest-resource-blurb').first()).toHaveText(
        'Read <today> & explore',
      );
      await expect(picks).toHaveText(width < 768 ? ['Result', 'Hall'] : ['Event', 'Hall']);
      await expect(page.locator('.pagenest-resource-shortcuts')).toBeHidden();
      await expect(page.locator('.pagenest-resource-card')).toHaveCount(4);
      await page.getByRole('button', { name: 'All devices' }).click();
      await expect(picks).toHaveText(['Event', 'Hall']);
      await expect(picks.first()).toHaveAttribute('href', 'https://fixture.example/event');
      const trigger = page.getByRole('button', { name: 'Search and filter' });
      await trigger.press('Enter');
      const search = page.getByRole('searchbox');
      await expect(search).toBeFocused();
      await search.fill('festival');
      await expect(featured).toBeHidden();
      await expect(
        page.locator('.pagenest-resource-results .pagenest-resource-card:visible'),
      ).toHaveCount(1);
      await search.press('Escape');
      await expect(picks).toHaveCount(2);
      await search.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(panel).toBeHidden();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    });
    test('directory filtering keeps the field still and Enter focuses the first link', async ({
      page,
    }) => {
      await page.goto('/resources-ordered.html');
      // A second, unrelated widget may use the same class or button data.
      await page.evaluate(() => {
        const bar = document.createElement('div');
        bar.className = 'pagenest-resource-filter-bar';
        bar.id = 'other-widget';
        bar.hidden = true;
        bar.innerHTML = '<button data-scene="mobile">Other</button>';
        document.querySelector('main').append(bar);
      });
      await expect(page.locator('#other-widget')).toBeHidden();
      await expect(page.locator('#other-widget button')).not.toHaveAttribute('aria-pressed');
      const root = page.locator('[data-pagenest-content="resources"]');
      await root.getByRole('button', { name: 'Search and filter' }).press('Enter');
      const search = root.getByRole('searchbox');
      const top = (await search.boundingBox()).y;
      await search.fill('hall');
      expect((await search.boundingBox()).y).toBeCloseTo(top);
      await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
      await expect(search).toBeFocused();
      await search.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
      await expect(search).toHaveValue('hall');
      await search.press('Enter');
      const title = root.getByRole('link', { name: 'Hall', exact: true });
      await expect(title).toBeFocused();
      await expect(title).toHaveAttribute('href', 'https://fixture.example/hall');
      await page.setViewportSize({ width: width < 768 ? 1440 : 390, height: 900 });
      await expect(
        root.locator('button[data-scene="' + (width < 768 ? 'desktop' : 'mobile') + '"]'),
      ).toHaveAttribute('aria-pressed', 'true');
      await expect(title).toBeFocused();
      await search.fill('unmatched term');
      await search.press('Enter');
      await expect(search).toBeFocused();
      await expect(root.locator('.pagenest-resource-empty')).toBeVisible();
      const writes = await search.evaluate((field) => {
        const observer = new MutationObserver(() => {});
        observer.observe(field.closest('[data-pagenest-content]'), {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
        field.value += ' ';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        const count = observer.takeRecords().length;
        observer.disconnect();
        return count;
      });
      expect(writes).toBe(0);
    });
    test('directory Back restores the selected group without saving the search', async ({
      page,
    }) => {
      await page.goto('/resources-ordered.html');
      const root = page.locator('[data-pagenest-content="resources"]');
      await root.getByRole('button', { name: 'Search and filter' }).click();
      const select = root.getByRole('combobox', { includeHidden: true });
      await select.selectOption('0');
      await root.getByRole('searchbox').fill('public facility');
      await page.evaluate(() => history.replaceState({ other: true }, ''));
      await page.route('https://fixture.example/hall', (route) => route.fulfill({ body: 'Hall' }));
      await root.getByRole('link', { name: 'Hall', exact: true }).click();
      await page.goBack();
      await expect(select).toHaveValue('0');
      expect(await page.evaluate(() => history.state.other)).toBe(true);
      expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain(
        'public facility',
      );
      await expect(root.locator('.pagenest-resource-card:visible')).toHaveCount(1);
      await page.reload();
      await expect(select).toHaveValue('');
    });
    test('directory pins use the live internal link and only persist on Save', async ({
      page,
      baseURL,
    }) => {
      await page.route('**/resources-pins.html', async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replaceAll('https://fixture.example', baseURL);
        await route.fulfill({ response, body });
      });
      await page.goto('/resources-pins.html');
      const open = page.getByRole('button', { name: 'Pinned tools' });
      const dialog = page.getByRole('dialog');
      const nav = page.getByRole('navigation', { name: 'Pinned on this device' });
      await open.press('Enter');
      await expect(dialog.getByRole('checkbox')).toHaveCount(1);
      await dialog.getByRole('checkbox', { name: 'Hall' }).press('Space');
      await page.keyboard.press('Escape');
      await expect(open).toBeFocused();
      expect(await page.evaluate(() => localStorage.length)).toBe(0);
      await open.click();
      await dialog.getByRole('checkbox').check();
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect(nav.getByRole('link', { name: 'Hall' })).toHaveAttribute(
        'href',
        baseURL + '/hall',
      );
      expect(await page.evaluate(() => Object.values(localStorage))).toEqual(['["hall"]']);
      await page.reload();
      await expect(nav.getByRole('link')).toHaveCount(1);
      await open.click();
      await dialog.getByRole('button', { name: 'Clear' }).click();
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect(nav).toBeHidden();
      expect(await page.evaluate(() => localStorage.length)).toBe(0);
    });
    test('directory pin search spans device groups without changing the main filters', async ({
      page,
      baseURL,
    }) => {
      await page.route('**/resources-many.html', async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replaceAll('https://fixture.example', baseURL);
        await route.fulfill({ response, body });
      });
      await page.goto('/resources-many.html');
      const root = page.locator('[data-pagenest-content="resources"]');
      const dialog = root.getByRole('dialog');
      const open = root.getByRole('button', { name: 'Pinned tools' });
      const query = root.locator('.pagenest-resource-controls input');
      const target = width < 768 ? 'Desk editor' : 'Phone game';
      const scene = root.locator(
        'button[data-scene="' + (width < 768 ? 'mobile' : 'desktop') + '"]',
      );
      const recover = root.locator('.pagenest-resource-recover');
      await root.getByRole('button', { name: 'Search and filter' }).click();
      await query.fill(target);
      await expect(recover).toContainText('all devices');
      await query.press('Enter');
      await expect(recover).toBeFocused();
      await open.click();
      const finder = dialog.getByRole('searchbox');
      await expect(dialog.getByRole('checkbox')).toHaveCount(6);
      await dialog.getByRole('checkbox', { name: 'Hall' }).check();
      await finder.fill(target.toUpperCase());
      await expect(dialog.getByRole('checkbox')).toHaveCount(2);
      await finder.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
      await expect(finder).toBeFocused();
      await finder.press('Enter');
      await expect(dialog.getByRole('checkbox', { name: target })).toBeFocused();
      await page.keyboard.press('Space');
      await finder.fill('absent');
      await expect(dialog.getByRole('checkbox', { checked: true })).toHaveCount(2);
      await expect(dialog.getByText(/No matching tools/)).toBeVisible();
      await finder.press('Escape');
      await expect(finder).toHaveValue('');
      await expect(dialog.getByRole('checkbox')).toHaveCount(6);
      await dialog.getByRole('button', { name: 'Save' }).click();
      await expect(open).toBeFocused();
      await expect(query).toHaveValue(target);
      await expect(scene).toHaveAttribute('aria-pressed', 'true');
      await query.press('Escape');
      const nav = root.getByRole('navigation', { name: 'Pinned on this device' });
      await expect(nav.getByRole('link')).toHaveText(['Hall', target]);
      await page.reload();
      await expect(nav.getByRole('link')).toHaveText(['Hall', target]);
      await expect(scene).toHaveAttribute('aria-pressed', 'true');
      await root.getByRole('button', { name: 'Search and filter' }).click();
      await query.fill(target);
      await recover.click();
      await expect(query).toHaveValue(target);
      await expect(root.locator('button[data-scene=""]')).toHaveAttribute('aria-pressed', 'true');
      await expect(root.getByRole('link', { name: target })).toBeFocused();
      await query.fill('absent');
      await recover.click();
      await expect(query).toBeFocused();
      await expect(query).toHaveValue('');
    });
    test('only eligible tools appear when the directory grows from 20 to 23', async ({
      page,
      baseURL,
    }) => {
      await page.route(/\/resources-(20|23)\.html$/, async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replaceAll('https://fixture.example', baseURL);
        await route.fulfill({ response, body });
      });
      for (const size of [20, 23]) {
        await page.goto('/resources-' + size + '.html');
        const root = page.locator('[data-pagenest-content="resources"]');
        await root.getByRole('button', { name: 'Search and filter' }).click();
        await root.getByRole('button', { name: 'Pinned tools' }).click();
        const picker = root.getByRole('dialog');
        await expect(picker.getByRole('checkbox')).toHaveCount(size);
        await picker.getByRole('searchbox').fill('Game ');
        for (const name of ['Game 1', 'Game 2', 'Game 3']) {
          const choice = picker.getByRole('checkbox', { name, exact: true });
          if (size === 20) await expect(choice).toHaveCount(0);
          else await choice.check();
        }
        if (size === 23) {
          await picker.getByRole('searchbox').fill('');
          await picker.getByRole('checkbox', { name: 'Hall', exact: true }).check();
          await expect(picker.getByRole('checkbox', { checked: true })).toHaveCount(4);
          await expect(picker.getByRole('checkbox', { name: 'Desk editor' })).toBeDisabled();
        }
      }
    });
    test('directory aliases and descriptions use only approved, visible tools', async ({
      page,
      baseURL,
    }) => {
      await page.route('**/resources-many.html', async (route) => {
        const response = await route.fetch();
        const body = (await response.text())
          .replaceAll('https://fixture.example', baseURL)
          .replace('Desk editor</a>', 'Markdown 工作台</a> — 预览')
          .replace('Phone game</a>', '你画我猜</a> — 轮流画画')
          .replace('Shared list</a>', '表格工作台</a> — CSV<span hidden>ignored</span>')
          .replace('Phone timer</a>', '图片轻工坊</a>')
          .replace('data-resource-slug="extra-3"', 'hidden data-resource-slug="extra-3"')
          .replace('External</a>', '文本对照</a>');
        await route.fulfill({ response, body });
      });
      await page.goto('/resources-many.html');
      const root = page.locator('[data-pagenest-content="resources"]');
      await root.getByRole('button', { name: 'Search and filter' }).click();
      await root.locator('button[data-scene=""]').click();
      const search = root.locator('.pagenest-resource-controls input');
      const dialog = root.getByRole('dialog');
      const queries = [
        ['ＭＤ 预览', ['Markdown 工作台']],
        ['画猜', ['你画我猜']],
        ['csv', ['表格工作台']],
        ['md5', []],
        ['压图', []],
        ['图片轻工坊', []],
        ['ignored', []],
        ['extra-0', []],
        ['diff', []],
      ];
      for (const [word, expected] of queries) {
        await search.fill(word);
        await expect(root.locator('.pagenest-resource-card-title:visible')).toHaveText(expected);
      }
      await root.getByRole('button', { name: 'Pinned tools' }).click();
      for (const [word, expected] of queries) {
        await dialog.getByRole('searchbox').fill(word);
        await expect(dialog.locator('label:visible')).toHaveText(expected);
      }
    });
    test('device order moves section ranges, preserves source card order and filter identity', async ({
      page,
    }) => {
      await page.goto('/resources-ordered.html');
      const headings = page.locator('.pagenest-resource-results [data-pagenest-section]');
      const select = page.locator('.pagenest-resource-controls select');
      const values = () =>
        select.locator('option').evaluateAll((nodes) => nodes.map((node) => node.value));
      await expect(headings).toHaveText(
        width < 768 ? ['Results', 'Facilities', 'Events'] : ['Events', 'Results', 'Facilities'],
      );
      expect(await values()).toEqual(width < 768 ? ['', '2', '0'] : ['', '1', '0']);
      await expect(page.locator('#unrelated-note')).toHaveCount(1);
      expect(
        await page
          .locator('#facility-introduction')
          .evaluate((node) => node.previousElementSibling.textContent),
      ).toBe('Facilities');
      await page.getByRole('button', { name: 'All devices' }).click();
      await expect(headings).toHaveText(['Facilities', 'Events', 'Results']);
      expect(await values()).toEqual(['', '0', '1', '2']);
      await page.getByRole('button', { name: 'Search and filter' }).click();
      await select.selectOption('0');
      await expect(
        page.locator('[data-pagenest-list="0"] .pagenest-resource-card-title'),
      ).toHaveText(['External', 'Hall']);
      await page.locator('button[data-scene="desktop"]').click();
      await expect(select).toHaveValue('0');
      await expect(headings).toHaveText(['Events', 'Results', 'Facilities']);
      await select.selectOption('1');
      const search = page.getByRole('searchbox');
      await search.fill('unmatched term');
      await expect(select).toHaveValue('1');
      await page.locator('button[data-scene="mobile"]').click();
      await expect(select).toHaveValue('');
      await expect(search).toHaveValue('unmatched term');
    });
    test('generic guide lists, keyboard and preserved empty anchors', async ({ page }) => {
      await page.goto('/guide.html');
      await expect(page.locator('details')).toHaveCount(3);
      await expect(page.locator('details[open]')).toHaveCount(2);
      await expect(page.locator('#arrival')).toHaveCount(1);
      await expect(page.locator('#venue-existing')).toHaveCount(1);
      await page.getByRole('button', { name: 'Section overview' }).click();
      await expect(page.locator('details[open]')).toHaveCount(0);
      const summary = page.locator('details summary').first();
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('details[open]')).toHaveCount(1);
      await page.getByRole('button', { name: 'Section overview' }).click();
      await page.evaluate(() => {
        location.hash = '#arrival';
      });
      await expect(page.locator('details[open]')).toHaveCount(1);
      await expect(page.locator('details').first()).toHaveAttribute('open', '');
      await page.getByRole('button', { name: 'Expand reading lists' }).click();
      await expect(page.locator('details[open]')).toHaveCount(3);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    });
    test('native reading links and chapter display preserve identities and TeX', async ({
      page,
    }) => {
      await page.goto('/reading.html');
      await expect(page.getByRole('navigation', { name: 'Reading links' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Findings' })).toHaveAttribute(
        'href',
        '#existing-findings',
      );
      await page.goto('/chapter.html');
      await expect(page.locator('#spacing')).toHaveText('中文 API 与 HTTP 连接中文API');
      await expect(page.locator('#spacing')).toHaveAttribute('title', '中文API');
      await expect(page.locator('#spacing')).toHaveAttribute('data-pagenest-block', 'b-spacing');
      await expect(page.locator('#code')).toHaveText('中文API');
      await expect(page.locator('#tex')).toHaveText('中文 $中A$ 与 \\(中B\\) \\[中C\\]');
      await expect(page.locator('#split-tex')).toHaveText('中文 $中A$');
      await expect(page.locator('#existing-id')).toHaveCount(1);
      await expect(page.locator('#repeat-2')).toHaveCount(1);
      await expect(page.locator('#old-repeat')).toHaveCount(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    });
    test('no JavaScript keeps complete native guide and public resources', async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width, height: 900 },
      });
      const page = await context.newPage();
      await page.goto(baseURL + '/resources.html');
      await expect(page.locator('li')).toHaveCount(4);
      await expect(page.locator('#facility-introduction')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Result', exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Private', exact: true })).toHaveCount(0);
      await page.goto(baseURL + '/guide.html#arrival');
      await expect(page.getByText('Hall stop', { exact: true })).toBeVisible();
      await expect(page.getByText('Venue detail', { exact: true })).toBeVisible();
      await expect(page.getByText('Exit detail', { exact: true })).toBeVisible();
      await expect(page.getByText('Native introduction.')).toBeVisible();
      await expect(page.locator('details')).toHaveCount(0);
      await page.goto(baseURL + '/reading.html');
      await expect(page.getByRole('link', { name: 'Observations' })).toHaveAttribute(
        'href',
        '#observations',
      );
      await context.close();
    });
  });
}

test('editorial shortcuts retain authorized links without counting duplicates', async ({
  page,
}) => {
  await page.goto('/resources-featured.html');
  await page.getByRole('button', { name: 'Mobile', exact: true }).click();
  await expect(page.locator('.pagenest-resource-shortcuts')).toBeHidden();
  await page.getByRole('button', { name: 'All devices' }).click();
  await expect(page.locator('.pagenest-resource-shortcuts a')).toHaveCount(1);
  await expect(page.locator('.pagenest-resource-shortcuts a')).toHaveAttribute(
    'href',
    'https://fixture.example/event',
  );
  await expect(page.locator('.pagenest-resource-related')).toBeVisible();
  await expect(page.locator('.pagenest-resource-card')).toHaveCount(4);
  await expect(page.getByRole('searchbox')).toBeVisible();
});
