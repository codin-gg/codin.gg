import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './test',
  snapshotPathTemplate: '{testDir}/snapshots/{projectName}/{arg}{ext}',
  use: {
    baseURL: 'http://127.0.0.1:4173'
  },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
    },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }
    }
  ],
  webServer: {
    command: 'node test/serve.js',
    url: 'http://127.0.0.1:4173/index.html',
    timeout: 5000,
    reuseExistingServer: false
  }
})
