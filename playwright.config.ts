import { defineConfig, devices } from '@playwright/test';
import { APP_PORT, SIM_PORT } from './e2e/config';

const baseURL = `http://127.0.0.1:${APP_PORT}`;
const supabase = `http://127.0.0.1:${SIM_PORT}`;

export default defineConfig({
  testDir: './e2e',
  // One database for every test, so they run one after another.
  workers: 1,
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  // Local machines use the installed Chrome; CI downloads Chromium.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } }],
  webServer: [
    { command: 'bun e2e/server.ts', url: `${supabase}/uji/pesanan`, reuseExistingServer: false },
    {
      command: `bun run dev --hostname 127.0.0.1 --port ${APP_PORT}`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
      // Set here so that a real project in .env.local is never reached from the tests.
      env: {
        ARSC_LOCAL_MODE: 'true',
        ARSC_LOCAL_SUPABASE_URL: supabase,
        ARSC_LOCAL_SUPABASE_SERVICE_ROLE_KEY: 'simulasi',
        ARSC_LOCAL_CAPABILITY_SECRET: 'rahasia-simulasi-yang-cukup-panjang-untuk-tes',
        ARSC_DB_SCHEMA: 'arsc_printing',
        ARSC_STORAGE_BUCKET: 'arsc_printing_documents',
        NEXT_PUBLIC_SUPABASE_URL: supabase,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'simulasi',
        NEXT_TELEMETRY_DISABLED: '1',
      },
    },
  ],
});
