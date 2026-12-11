---
"@veltra/mobile": patch
---

修复 `message` 提示在离场动画期间文字重新折行的问题：长文案在「显示中」与「离场动画中」的折行位置不同，离场时第一行会多排约 2 个字。

离场时 `position: absolute` 会把 `max-width: 100%` 的参照盒子从容器 content box 换成 padding box，容器原有横向内边距让可排版宽度多出 2 倍留白。现在两侧留白改由消息自身的 margin 承担，离场态另补回这 2 倍留白，两种状态折行一致。`prefers-reduced-motion` 下同样生效。
