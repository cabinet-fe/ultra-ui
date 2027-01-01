import { defineConfig } from 'vite-plus'

export default defineConfig({
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },
  test: { include: ['src/**/*.test.ts'], globals: true },
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  pack: { entry: ['src/index.ts'], platform: 'browser', unbundle: true, sourcemap: true, dts: true }
})
