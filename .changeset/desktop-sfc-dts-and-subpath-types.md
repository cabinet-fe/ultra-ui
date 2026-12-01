---
'@veltra/desktop': patch
'@veltra/directives': patch
'@veltra/utils': patch
'@veltra/styles': patch
'@veltra/ai': patch
'@veltra/sheet': patch
'@veltra/icons': patch
---

修复组件声明文件此前未产出、以及子路径 `types` 无扩展名导致的宿主类型检查失败（与 `@veltra/mobile` 同批修复）。

**组件声明文件缺失**：`vp pack` 的默认 `tsc` 生成器只 emit `.ts` 的声明，`.vue` SFC 一个都不产出。`dist/index.d.ts` 里的相对 import 悬空数：desktop 107/220、ai 18/44、sheet 1/4、icons 217/217。宿主 `skipLibCheck: false` 时 `import { UButton } from '@veltra/desktop'` 即报几十条：

```text
node_modules/@veltra/desktop/dist/index.d.ts: error TS7016:
  Could not find a declaration file for module './components/button/button.js'
```

现在 `pack.dts` 走 vue-tsc 通道（`vue: { vueCompilerOptions: { skipTemplateCodegen: true } }`），全部 SFC 声明产出，各包悬空数归零。`desktop` 另修一处类型转发：`progress.vue` 经 `types` barrel 拿 `ColorType` 会落成 `index_d_exports.ColorType`（该命名空间不含 utils 转发的类型），改为直接从 `@veltra/utils` 导入。

**子路径 `types` 无扩展名**：`"./*"` 的 `types` 原本是无扩展名目标，TS 不在 exports 目标里补全（`tsc` 报 `TS2307`），Node ESM 也不补（`ERR_MODULE_NOT_FOUND`）。`import '@veltra/desktop/components/button/style'` 此前直接 `TS2882`。现在通配改为带扩展名的 `./*` + `./*.js` 两条；`desktop` 新增显式 `./types`、`utils` 新增显式 `./types` 与 `./shared`（都是「目录/index」型，通配表达不了，原本也解析不了）。

**`@veltra/styles` 的 `.css` 子路径补类型条件**：`./*.css` 的 `types` 现指向 `dist/css.d.ts`，让组件声明产物里保留的 `import '@veltra/styles/transitions/fade.css'` 在 TS 6 的 `noUncheckedSideEffectImports` 下也能解析（否则 `skipLibCheck: false` 的宿主会沿用到 TS2882）。

**`@veltra/ai` 的 `markstream-vue/index.css` 补 ambient 声明**：该依赖的 `exports["./index.css"]` 是纯 CSS 目标、没有 `types` 条件，`components/ai-bubble/style.ts` 的副作用 import 会原样留在声明产物里，宿主只要 `import { UAiChat } from '@veltra/ai'` 就报 TS2882（`2.8.1` 已有此问题）。现随包发布 `dist/css-shims.d.ts`（`declare module 'markstream-vue/index.css'`），由根 `dist/index.d.ts` 与 `dist/components/ai-bubble/style.d.ts` 经 `import './css-shims.js'` 引入；该模块为空且被 tree-shake，运行时产物与 CSS 加载方式均未改变。

公开根导出与发布内容（`files`）不变；`@veltra/compositions` 的导出面未变化，故不在本次 changeset 内（`fixed` 组内会随组一并升版本）。
