---
'@veltra/mobile': patch
---

修复组件声明文件此前未产出、以及子路径 `types` 无扩展名导致的宿主类型检查失败。

**组件声明文件缺失**：`vp pack` 的默认 `tsc` 生成器只 emit `.ts` 的声明，`.vue` SFC 一个都不产出，`dist/index.d.ts` 里 92 条相对引用有 43 条指向不存在的 `components/<name>/<name>.d.ts`。宿主 `skipLibCheck: false` 时只要 `import { UButton } from '@veltra/mobile'` 就会喷几十条：

```text
node_modules/@veltra/mobile/dist/index.d.ts: error TS7016:
  Could not find a declaration file for module './components/button/button.js'
```

现在 `pack.dts` 走 vue-tsc 通道（`vue: { vueCompilerOptions: { skipTemplateCodegen: true } }`），SFC 的 `props` / `emits` / `exposed` / `slots` 声明全部产出，悬空数 43 → 0。组件类型是真实类型而非 `any`：`ButtonProps.size` 传 `'huge'` 仍报错。

**子路径 `types` 无扩展名**：`"."` / `"./*"` 之外的子路径原本 `types: "./dist/*"`，TS 不在 exports 目标里补扩展名，`tsc`（`bundler` 与 `NodeNext`）报 `TS2307`，Node ESM 报 `ERR_MODULE_NOT_FOUND`，只有打包器兜得住。`import '@veltra/mobile/components/button/style'` 此前直接 `TS2882`。现在通配改为带扩展名的 `./*` + `./*.js` 两条（`types` → `./dist/*.d.ts`、`import` → `./dist/*.js`），不带扩展名与带 `.js` 两种写法都能被 `tsc`、Node ESM 与打包器解析；不存在的路径仍然解析失败。

公开根导出与发布内容（`files`）不变。
