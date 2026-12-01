/**
 * 第三方纯 CSS 子路径的类型占位，构建时由 `pack.copy` 原样拷到 `dist/css-shims.d.ts`。
 *
 * `markstream-vue@2.0.33` 的 `exports["./index.css"]` 是纯 CSS 目标、没有 `types` 条件，
 * 而 `components/ai-bubble/style.ts` 需要以副作用形式 import 它（样式由宿主 bundler 从依赖里取，
 * 不在本包 `style2.css` 内联）。声明产物会原样保留该说明符，宿主在 TS 6 默认开启的
 * `noUncheckedSideEffectImports` 下就会报 TS2882；`skipLibCheck: false` 时更会沿用到本包 d.ts。
 *
 * 本文件必须是「全局脚本」形态（无顶层 `export`），`declare module` 才作为 ambient 声明生效；
 * 因此不能交给 dts 生成器——它会给没有模块语句的文件补 `export {}`（rolldown-plugin-dts 的
 * `needsScopeMarker`），那样就退化成模块增强、修不了这个报错。拷到 dist 后由 `dist/index.d.ts`
 * 顶部的 `import './css-shims.js'` 引入（`import` 形态才会被写进 emit 的 d.ts，
 * `import type` 与三斜线指令都会被丢弃），使「宿主只写 `import { UAiChat } from '@veltra/ai'`」
 * 也能加载到该声明。
 */
declare module 'markstream-vue/index.css' {}
