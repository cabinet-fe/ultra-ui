---
'@veltra/desktop': patch
---

`UPasswordInput` 改为原生密码框，Bitwarden 等密码管理器与浏览器自动填充可以识别并填充。

此前内部 `<input>` 固定为 `type="text"` + `autocomplete="off"`，靠往输入框里写入 `●` 字符再反推真实密码来遮蔽：密码管理器认不出密码框，即使被整值写入，反推出的值也是错的。现在内部 `<input>` 是原生 `type="password"`，遮蔽由浏览器完成，明文切换只改 `type`，`modelValue` 始终是真实密码。

- 新增 `autocomplete` 属性，默认 `'current-password'`（登录场景）；注册 / 改密页传 `'new-password'`，API 密钥等非登录凭据传 `'off'`。
- `UInput` 新增 `type`（`'text' | 'password'`，默认 `'text'`）与 `autocomplete`（默认 `'off'`，与此前写死的行为一致）两个属性。登录页的账号框传 `autocomplete="username"`，并与密码框放进同一个 `UForm`，密码管理器才会成对填充。
- 只读态（含 `UForm` 整表只读）下密码仍按 `●` 掩码输出；`UInput` 传 `type="password"` 时只读态同样掩码，不输出明文。
- 浏览器自动填充后，输入框的底色与文字色与未填充时保持一致。此前 `UInput` 在 `:-webkit-autofill` 上写的 `color: … !important` 被浏览器 UA 样式的 `!important` 压过，并不生效。

迁移：此前依赖「密码框不会被浏览器自动填充」的用法——例如用 `UPasswordInput` 承载 API 密钥——改传 `autocomplete="off"`。`PasswordInputProps` 不再包含 `type`（此前传入也不生效）。
