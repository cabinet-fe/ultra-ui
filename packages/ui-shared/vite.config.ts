import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import unpluginVueJsx from 'unplugin-vue-jsx/rolldown'
import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  // 仅供 Vitest 编译 SFC；`vp pack` 使用下方 pack.plugins。
  plugins: [vue(), vueJsx()],
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },

  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },

  // 默认 node；需要 DOM 的测试文件在文件头加 // @vitest-environment happy-dom
  test: { include: ['src/**/*.test.ts'], globals: true, environment: 'node', fsModuleCache: true },

  pack: {
    deps: {
      // tsdown <0.23 compatibility: resolve external dependency subpaths.
      // Remove to preserve subpath imports as written (the new default).
      // https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
      resolveDepSubpath: true,
      neverBundle: ['@veltra/utils', 'vue']
    },
    entry: ['src/index.ts'],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
    dts: true,
    plugins: [unpluginVue({ isProduction: true }), unpluginVueJsx()]
  }
})
