import { defineConfig } from 'vitest/config';

// Some tests search hundreds of villages, and shared machines can be slow.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 } });
