import { defineConfig } from 'vite-plus'

export default defineConfig({
  test: { include: ['src/**/*.test.ts'], globals: true },
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  pack: {
    entry: ['src/index.ts', 'src/types/index.ts', 'src/shared/index.ts'],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    dts: true
  }
})
