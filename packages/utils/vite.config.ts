import { defineConfig } from 'vite-plus'

export default defineConfig({
  // 默认 node；需要 DOM 的测试文件在文件头加 // @vitest-environment happy-dom
  test: { include: ['src/**/*.test.ts'], globals: true, environment: 'node', fsModuleCache: true },

  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },

  pack: {
    // `types` 类型聚合入口与 `shared` 常量桶都是对外承诺的子路径，
    // 作为独立 entry 才有同名 `.js` / `.d.ts`（否则只有被包内引用的零散文件）。
    entry: ['src/index.ts', 'src/types/index.ts', 'src/shared/index.ts'],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
    deps: {
      // tsdown <0.23 compatibility: resolve external dependency subpaths.
      // Remove to preserve subpath imports as written (the new default).
      // https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
      resolveDepSubpath: true,
      neverBundle: ['@cat-kit/core', 'vue']
    },
    dts: true
  }
})
