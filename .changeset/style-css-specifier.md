---
"@veltra/styles": patch
"@veltra/directives": patch
"@veltra/desktop": patch
"@veltra/mobile": patch
"@veltra/ai": patch
---

过渡与动画样式改为以 `.css` 说明符引入，消费方打包不再需要 sass 预处理器。

`@veltra/styles` 新增 `@veltra/styles/*.css` 导出：`import '@veltra/styles/transitions/fade.css'` 在打包时解析到 `dist/*.css`；仓库内开发经 `sass` / `veltra-dev` 条件仍走 `src/*.scss` 源。`@veltra/desktop`、`@veltra/mobile`、`@veltra/ai` 的组件 `style.ts` 已随之改用 `.css`，宿主导入组件样式时不再被动要求安装 `sass`。

旧写法在发布产物中会残留 `.scss` 说明符，需要宿主具备 sass：

```ts
// 旧（在 @veltra/desktop 等包的 style.ts 中，宿主构建时被要求解析 scss）
import '@veltra/styles/transitions/fade.scss'
// 新
import '@veltra/styles/transitions/fade.css'
```

`@veltra/directives` 的 `sideEffects` 补齐 `src/**/style.ts` 与 `src/**/*.scss`，修复 `@veltra/directives/ripple/style.js` 等指令样式在宿主打包时被当作无副作用模块摇掉、水波纹无样式的问题。
