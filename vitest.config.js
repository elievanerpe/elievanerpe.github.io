import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['tests/**/*.test.js'], globals: true, globalSetup: ['tests/site/construire.js'] } });
