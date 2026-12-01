import { resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import { NodePackageImporter } from 'sass-embedded'
import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

const repoRoot = resolve(import.meta.dirname, '../..')

const config = {
  // 仅供 Vitest 编译 SFC；`vp pack` 使用下方 pack.plugins。
  plugins: [vue()],
  css: { preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } } },
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },

  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },

  pack: {
    // `_internal/overlay-container` 经 `@veltra/mobile/components/_internal/overlay-container`
    // 深路径被宿主的设备外壳使用（注册承载元素），包内组件只 import 它的 getter/滚动锁，
    // 故必须作为独立 entry：unbundle 模式下非 entry 模块只保留被内部引用的导出，
    // 否则 `setOverlayContainer` 与容器状态会被摇掉、d.ts 也不产出，宿主报 IMPORT_IS_UNDEFINED。
    entry: [
      'src/index.ts',
      'src/components/**/style.ts',
      'src/components/_internal/overlay-container.ts'
    ],
    platform: 'browser',
    format: ['esm'],
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: {
      moduleSideEffects: [{ test: /\/components\/[^/]+\/style\.ts$/, sideEffects: true }]
    },
    deps: {
      alwaysBundle: [],
      onlyBundle: false,
      neverBundle: [
        'vue',
        '@veltra/utils',
        '@veltra/compositions',
        '@veltra/styles',
        '@veltra/icons',
        '@cat-kit/core'
      ]
    },
    dts: true,
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    },
    plugins: [unpluginVue({ isProduction: true })]
  }
}

export default defineConfig(config as Parameters<typeof defineConfig>[0])
