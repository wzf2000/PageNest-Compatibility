const { defineConfig } = require('@playwright/test');
const path = require('node:path');
const base = require('../playwright.config.cjs');
const files = [
  'reading-center.spec.cjs',
  'reading-article-scope.spec.cjs',
  'account-reading.spec.cjs',
  'reading-sync.spec.cjs',
  'admin-design.spec.cjs',
  'pdf-viewer.spec.cjs',
  'notifications.spec.cjs',
];
module.exports = defineConfig({
  ...base,
  testDir: __dirname,
  testIgnore: [],
  outputDir: '../.runtime/reader-ux-webkit-results',
  forbidOnly: !!process.env.CI,
  workers: 1,
  // macOS WebKit can stall on navigation after 63 contexts in one browser.
  // Give each file a fresh worker while keeping --project=webkit and snapshot names.
  projects: files.map((testMatch) => ({
    name: 'webkit',
    testMatch,
    use: { browserName: 'webkit' },
  })),
  webServer: { ...base.webServer, cwd: path.resolve(__dirname, '..') },
});
