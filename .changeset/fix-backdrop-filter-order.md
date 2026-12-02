---
'@veltra/styles': patch
'@veltra/desktop': patch
'@veltra/mobile': patch
---

修复毛玻璃在 lightningcss 1.33 压缩后丢失无前缀 `backdrop-filter`。

`backdrop-filter` 与 `-webkit-backdrop-filter` 相邻时，lightningcss 会把「无前缀在前、前缀在后」当成重复属性，只保留后一条 `-webkit-`，导致 Chrome / Firefox 的毛玻璃全部失效。现将所有相邻对改为前缀在前、无前缀在后，并在 `bun run style:check` 中新增同规则内前缀声明顺序校验，防止新增组件再写反。
