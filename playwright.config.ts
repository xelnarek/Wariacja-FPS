import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 180_000,
  workers: 1,
  expect: { timeout: 45_000 },
  use: {
    baseURL: 'http://127.0.0.1:4262/Wariacja-FPS/',
    viewport: { width: 800, height: 450 },
    launchOptions: {
      executablePath: process.env.CHROMIUM,
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-unsafe-webgpu',
        '--enable-features=Vulkan', '--use-vulkan=swiftshader'],
    },
  },
  webServer: {
    command: 'node tests/serve.mjs',
    port: 4262,
  },
});
