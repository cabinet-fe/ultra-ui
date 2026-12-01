import { resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { NodePackageImporter } from 'sass-embedded'
import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

const repoRoot = resolve(import.meta.dirname, '../..')

const config = {
  // 仅供 Vitest 编译 SFC/TSX（测试会经 veltra-dev 拉入 desktop 源码）；`vp pack` 使用下方 pack.plugins。
  plugins: [vue(), vueJsx()],
  css: { preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } } },
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },

  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },

  // 默认 node；需要 DOM 的测试文件在文件头加 // @vitest-environment happy-dom
  test: { include: ['src/**/*.test.ts'], globals: true, environment: 'node', fsModuleCache: true },

  pack: {
    entry: ['src/index.ts', 'src/style.ts', 'src/components/**/style.ts'],
    platform: 'browser',
    format: ['esm'],
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: {
      moduleSideEffects: [{ test: /\/components\/[^/]+\/style\.ts$/, sideEffects: true }]
    },
    deps: {
      onlyBundle: false,
      neverBundle: [
        'vue',
        'markstream-vue',
        '@cat-kit/core',
        '@veltra/utils',
        '@veltra/compositions',
        '@veltra/desktop',
        '@veltra/icons',
        '@veltra/styles'
      ]
    },
    // SFC 声明走 vue-tsc 通道（默认 tsc 不 emit `.vue`）；skipTemplateCodegen 见 mobile 包同处注释。
    dts: { vue: { vueCompilerOptions: { skipTemplateCodegen: true } } },
    // 第三方纯 CSS 子路径（markstream-vue/index.css）的 ambient 声明不能过 dts 生成器：
    // 无模块语句的文件会被补 `export {}` 而退化成模块增强，修不了宿主侧的 TS2882。
    // 原样拷进 dist，由 d.ts 顶部的 `import './css-shims.js'` 引入；同名 .js 也一并拷，
    // 让该说明符在产物里有落点（它是被 tree-shake 掉的空模块，不进运行时）。
    copy: [
      { from: 'src/css-shims.d.ts', to: 'dist' },
      { from: 'src/css-shims.js', to: 'dist' }
    ],
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    },
    plugins: [unpluginVue({ isProduction: true })]
  }
}

export default defineConfig(config as Parameters<typeof defineConfig>[0])
