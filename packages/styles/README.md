# 样式系统

样式系统主要包含以下内内容：

- 规范化样式
- 预设的 Vue3 过渡样式
- 主题系统
- scss 工具

## 规范化样式

通常在 `main.ts` 中导入 `normalize` 样式：

```ts
import '@veltra/styles/normalize'
```

## 预设的 Vue3 过渡样式

### 全部导入

可以在 `main.ts` 中全局导入:

```ts
import '@veltra/styles/transitions'
```

### 单独导入

如果对体积有严格要求，不想导入未使用的过渡效果，可以在局部使用以下导入的方式

```ts
import '@veltra/styles/transitions/fade.css'
```

## scss 工具

本包提供了一些常用的 `scss` 工具，包括常用的 `mixins` 与 常用的 `functions`, 你还可以通过覆盖变量 $namespace 来使用当前库的同一套工具体系，只不过是命名空间不一样。

## 主题加载以及切换

从 `@veltra/styles/theme` 导入预设主题，在入口（SSR 则在 `onMounted`）调用 `loadTheme`：

```ts
import { loadTheme, lightTheme, irisTheme, auroraTheme } from '@veltra/styles/theme'

loadTheme() // 默认 lightTheme（默认开启轻毛玻璃效果）
loadTheme(irisTheme) // 应用指定预设
loadTheme(darkTheme, false) // 关闭切换过渡动画
loadTheme(lightTheme, { glass: false }) // 全局关闭毛玻璃效果（后续切换主题沿用该设置）
loadTheme(darkTheme, { transition: false, glass: true }) // 同时控制过渡动画与毛玻璃开关
```

切换主题时默认在支持的浏览器中通过 View Transitions API 从视口中心播放圆形涟漪过渡；首屏初始化、SSR、`prefers-reduced-motion: reduce` 或不支持的浏览器自动降级为同步切换。可通过导出的只读响应式状态 `glassEnabled` 读取当前全局毛玻璃开关。

预设主题按系列组织，应用主题即确定明暗（`html[data-theme]` 同步写入）：

- 浅色系：`lightTheme`、`irisTheme`、`celadonTheme`、`guochaoTheme`、`wildTheme`、`newspaperTheme`
- 深色系：`darkTheme`、`auroraTheme`、`midnightTheme`、`neonTheme`、`gildedTheme`、`metalTheme`

基于预设派生自定义主题：

```ts
loadTheme(lightTheme.new({ color: { primary: '#ff6600' } }))
```

深色派生需声明系列：`lightTheme.new({...}, { series: 'dark' })`。
