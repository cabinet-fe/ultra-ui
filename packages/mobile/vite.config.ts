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
    entry: ['src/index.ts', 'src/components/**/style.ts'],
    platform: 'browser',
    format: ['esm'],
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: {
      moduleSideEffects: [{ test: /\/components\/[^/]+\/style\.ts$/, sideEffects: true }]
    },
    deps: {
      alwaysBundle: ['@veltra/ui-shared', /^@veltra\/ui-shared(\/|$)/],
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
    // 子路径带 .ts / .vue 后缀，只有 veltra-dev 指向源码；默认条件会落到不存在的 dist 文件，声明无法内联。
    inputOptions: {
      resolve: { conditionNames: ['veltra-dev', 'module', 'import', 'browser', 'default'] }
    },
    // eager：ui-shared 源文件不在本包 rootDir 内，按文件惰性 emit 会得到空声明。
    // resolver tsc：沿 tsconfig customConditions 把类型解析到 ui-shared 源码再打进声明。
    dts: { eager: true, resolver: 'tsc' },
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    },
    plugins: [unpluginVue({ isProduction: true })]
  }
}

export default defineConfig(config as Parameters<typeof defineConfig>[0])
