import { defineConfig } from '@playwright/test'

// Tests run against the production build. Build first: npm run build && npm run test:e2e
export default defineConfig({
  testDir: 'tests', fullyParallel: true, workers: 4, timeout: 40_000, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4280/' },
  webServer: [
    { command: 'node scripts/serve-static.mjs dist 4280 /', url: 'http://127.0.0.1:4280/', reuseExistingServer: false },
    { command: 'node scripts/serve-static.mjs dist-subpath 4281 /maison-varelle/', url: 'http://127.0.0.1:4281/maison-varelle/', reuseExistingServer: false },
  ],
})
