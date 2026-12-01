import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

const config = {
  run: {
    tasks: {
      build: {
        command: 'bun run icons:gen && bun run icons:build-vue',
        cache: { output: ['dist/**'] }
      }
    }
  },

  pack: {
    entry: ['src/index.ts', 'src/normal.ts', 'src/colorful.ts'],
    platform: 'browser',
    format: ['esm'],
    unbundle: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
    deps: { neverBundle: ['vue'] },
    // SFC 声明走 vue-tsc 通道（默认 tsc 不 emit `.vue`）；skipTemplateCodegen 见 mobile 包同处注释。
    dts: { vue: { vueCompilerOptions: { skipTemplateCodegen: true } } },
    plugins: [unpluginVue({ isProduction: true })]
  }
}

export default defineConfig(config as Parameters<typeof defineConfig>[0])
