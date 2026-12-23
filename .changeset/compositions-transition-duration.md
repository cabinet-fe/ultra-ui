---
"@veltra/compositions": patch
---

修复 `useCssTransition` 在 CSS 过渡时长为空串或非法值时返回 `NaN` 的问题，现统一回退为 `0`。
