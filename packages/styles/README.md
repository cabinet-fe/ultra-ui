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

### 边框流光

`mixins` 提供 `border-beam`，输出鼠标悬停时沿圆角外缘扫过一圈的彗星流光，扫完收拢成静态高亮描边（单个伪元素 + `mask` 镂空中心，兼容毛玻璃与半透明表面）。使用时同时引入全局 `@property` / `@keyframes`：

```ts
import '@veltra/styles/animations/border-beam.css'
```

```scss
@use 'pkg:@veltra/styles/mixins' as m;

.beam-card {
  @include m.border-beam(
    var(--u-card-beam-rgb, var(--u-color-primary-rgb)),
    var(--u-card-beam-width, 1.5px),
    var(--u-card-beam-duration, 1.2s)
  );
}
```

参数依次为 RGB 三元组、边框环宽度、扫过一圈的时长；静止态不启动动画，`:hover` 时淡入并只扫一圈（不循环，避免被读成加载中），`prefers-reduced-motion: reduce` 下只留静态底环。光头使用 `--u-color-on-primary` 提亮，扫完后由静态底环和柔和外发光接管。`@veltra/desktop` 的 `UCard` 可直接用 `hover-beam` 属性开启并自动引入该 CSS。

## 主题加载以及切换

从 `@veltra/styles/theme` 导入预设主题，在入口（SSR 则在 `onMounted`）调用 `loadTheme`：

```ts
import { loadTheme, lightTheme, warmPaperTheme, cinemaScopeTheme } from '@veltra/styles/theme'

loadTheme() // 默认 lightTheme（默认开启轻毛玻璃效果）
loadTheme(cinemaScopeTheme) // 应用指定预设
loadTheme(milkySoftTheme, false) // 关闭切换过渡动画
loadTheme(warmPaperTheme, { glass: false }) // 全局关闭毛玻璃效果（后续切换主题沿用该设置）
loadTheme(cinemaScopeTheme, { transition: false, glass: true }) // 同时控制过渡动画与毛玻璃开关
```

切换主题时默认在支持的浏览器中通过 View Transitions API 从视口中心播放圆形涟漪过渡；首屏初始化、SSR、`prefers-reduced-motion: reduce` 或不支持的浏览器自动降级为同步切换。可通过导出的只读响应式状态 `glassEnabled` 读取当前全局毛玻璃开关。

预设主题按系列组织，应用主题即确定明暗（`html[data-theme]` 同步写入）：

- 浅色系：`lightTheme`（默认）、`warmPaperTheme`、`milkySoftTheme`、`dopaminePopTheme`、`inkWashTheme`、`frostedAcrylicTheme`、`editorialBroadsheetTheme`
- 深色系：`darkTheme`（默认）、`cinemaScopeTheme`、`techToyTheme`、`futureSciFiTheme`、`midnightVinylTheme`、`noirAtelierTheme`

新增的 11 套预设自带 `font-family` / `font-family-display` / `font-family-label` 与本地字体文件；`loadTheme` 会在应用主题时按需动态加载该主题用到的字体 CSS，运行时不请求任何 CDN。字体文件位于 `@veltra/styles` 的包根 `fonts/` 子路径，随包分发。

基于预设派生自定义主题：

```ts
loadTheme(warmPaperTheme.new({ color: { primary: '#ff6600' } }))
```

深色派生需声明系列：`lightTheme.new({...}, { series: 'dark' })`。
