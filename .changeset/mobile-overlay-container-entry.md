---
'@veltra/mobile': patch
---

修复 `setOverlayContainer` 在发布产物中被 tree-shake、深路径导入拿到 `undefined` 的问题，并补上对应 d.ts。

`components/_internal/overlay-container` 此前只被包内组件间接依赖，不在 `pack.entry` 内，`unbundle` 构建只保留了被引用的 `getOverlayContainer` / `useOverlayScrollLock`，`setOverlayContainer` 与 `container` / `scrollLockEl` 两个模块状态一起被摇掉，且不产出 d.ts。宿主（手机壳 / device shell）经 `@veltra/mobile/components/_internal/overlay-container` 深路径注册承载元素时拿到 `undefined`，构建报 `IMPORT_IS_UNDEFINED`，弹层回退挂 body：

```ts
import { setOverlayContainer } from '@veltra/mobile/components/_internal/overlay-container'
// 1.5.2：setOverlayContainer 为 undefined
// error: IMPORT_IS_UNDEFINED（宿主打包阶段）
```

该文件现作为独立 entry 输出，`dist/components/_internal/overlay-container.js` 完整导出 `setOverlayContainer`、`getOverlayContainer`、`useOverlayScrollLock`，同名 `.d.ts` 一并产出；包内弹层组件仍 import 同一份产物，状态单例不变。公开根导出不变。

该子路径同时改为 `exports` 中的显式条目（`types` 指向 `.d.ts` 全名、`import` 指向 `.js`），修好 `.d.ts` 类型解析与 Node ESM 解析，不再依赖打包器补扩展名。不带扩展名导入现在对 `tsc`（`bundler` / `NodeNext`）与 Node ESM 均可直接使用：

```ts
import { setOverlayContainer } from '@veltra/mobile/components/_internal/overlay-container'

setOverlayContainer(shellEl, contentScrollEl)
```

此前该写法在 `tsc` 下报 `TS2307: Cannot find module`（`./*` 通配的 `types` 目标无扩展名，TS 不在 exports 目标里补全），Node ESM 下报 `ERR_MODULE_NOT_FOUND`，只有打包器能兜住。
