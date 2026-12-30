// Tests de Cartos. Local: sirve web/ en 8788 y el worker de salas en 8787 (room.js conecta ahí cuando el puerto es 8788).
// Contra producción: BASE_URL=https://cartjos.pages.dev npx playwright test
const { defineConfig, devices } = require('@playwright/test');

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8788';
const local = !process.env.BASE_URL;
const mobile = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: false, locale: 'es-ES' };

module.exports = defineConfig({
  testDir: '.',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [['list']],
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...mobile } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...mobile } },
  ],
  webServer: local ? [
    { command: 'npx wrangler dev --port 8787 --ip 127.0.0.1', cwd: '../rooms', port: 8787, reuseExistingServer: true, timeout: 120_000 },
    { command: 'npx wrangler pages dev --port 8788 --ip 127.0.0.1 --binding ADULT_PASSWORD=prueba-tests-cartos --d1 LOGS', cwd: '..', url: 'http://127.0.0.1:8788/', reuseExistingServer: true, timeout: 120_000 },
  ] : undefined,
});
