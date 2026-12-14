---
"@veltra/desktop": patch
---

升级 `UFileViewer` 与 `UImagePreviewer` 预览交互体验：

- `UImagePreviewer` 新增 `rotatable` 属性、`rotate-change` 事件与 `rotateLeft` / `rotateRight` 方法，支持 90° 旋转与 `R` / `Shift+R` 快捷键。
- `UFileViewer` 重构为单行顶栏、悬浮控制台与点阵画布布局，新增内嵌全屏扩展与图片旋转能力，内置按需加载 PDF JBIG2 / JPEG2000 解码器；移除 `sidebarWidth` 与 `downloadable` 属性。
