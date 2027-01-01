import { defineConfig } from 'vite-plus'

// 根 vite.config.ts 仅承担 monorepo 级 Vite+ 配置：
// - test：Vitest 多包 projects 入口（`vp test`；按变更范围跑测试用 `bun run test:changed`，即 scripts/test-changed.ts，可加 `--project @veltra/<pkg>` 收窄；根级文件有改动时回退全量重跑）
// - lint / fmt：Oxlint、Oxfmt（`vp lint`、`vp fmt`；类型检查由 lint.options.typeCheck 启用）
// - run：workspace 任务编排与缓存（`vp run`）
// - staged：pre-commit 检查（`vp staged`）
//
// 各 `@veltra/*` 库的 pack / 单包 test 配置位于包内 vite.config.ts。
export default defineConfig({
  test: {
    projects: [
      'packages/desktop',
      'packages/mobile',
      'packages/ai',
      'packages/styles',
      'packages/utils',
      'packages/compositions',
      'packages/sheet',
      'packages/ofd-core',
      'packages/ui-shared',
      'playground'
    ]
  },

  lint: {
    options: { typeAware: true, typeCheck: true },
    plugins: ['typescript', 'unicorn', 'oxc', 'vue'],
    categories: {
      correctness: 'error',
      suspicious: 'off',
      pedantic: 'off',
      perf: 'warn',
      style: 'off',
      restriction: 'off',
      nursery: 'off'
    },
    ignorePatterns: [
      '.agents/**',
      '**/dist/**',
      '**/node_modules/**',
      '**/*.test.ts',
      '**/__test__/**'
    ],
    rules: {
      'no-unused-expressions': 'off',
      'no-floating-promises': 'off',
      'unbound-method': 'off',
      // `void el.offsetHeight` / `void ref.value` 是强制回流与显式声明响应式依赖的惯用写法
      'no-meaningless-void-operator': 'off'
    }
  },

  fmt: {
    ignorePatterns: [
      '**/dist/**',
      '**/CHANGELOG.md',
      '.changeset/**',
      '**/components.d.ts',
      // 脚本生成物与第三方字体 CSS（部分文件由脚本做精确内容校验，禁止格式化改写）
      'packages/styles/fonts/**',
      'packages/styles/src/theme/font-loaders.ts',
      'packages/styles/src/theme/presets/index.ts',
      'packages/icons/src/normal.ts',
      'packages/icons/src/colorful.ts',
      'packages/icons/src/vue/**',
      'agent-docs/design.md'
    ],
    semi: false,
    singleQuote: true,
    bracketSpacing: true,
    bracketSameLine: false,
    trailingComma: 'none',
    jsxSingleQuote: true,
    objectWrap: 'collapse',
    experimentalSortPackageJson: true,
    experimentalSortImports: {}
  },

  run: { cache: { scripts: true, tasks: true } },

  staged: { '*.{ts,tsx,vue,js}': 'env TSRS_LINT_RUN_EXTERNAL_CODE=1 vp check --fix' }
})
