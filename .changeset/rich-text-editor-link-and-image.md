---
'@veltra/desktop': minor
---

重做 `URichTextEditor` 的链接与图片能力，修复占位文本与列表重叠。

- **修复插入链接不生效**：Lexical 0.53 的 `registerRichText` 不再内置 `TOGGLE_LINK_COMMAND` 监听，此前只注册 `LinkNode` 导致 `dispatchCommand` 无人响应、点击链接按钮静默失败。现由组件自行注册该命令并处理链接插入。
- **链接改用内置弹层**：替换浏览器原生 `prompt`。弹层含链接地址、新窗口开关、取消 / 确定；选区在链接内时进入编辑态，回显原地址并提供「移除链接」；选区折叠时额外提供「显示文字」输入，地址自动补协议（`example.com` → `https://example.com`）。点击链接统一在新窗口打开（编辑态与只读态一致，不再整页跳走），拖选链接文字不触发打开。
- **修复插入列表后占位文本不消失**：判空从 `getTextContent().trim()` 改为按块级结构判断（仅「唯一一个空段落」算空），空列表 / 空引用的文本内容是换行符，此前被误判为空文档导致占位文本与列表项重叠。
- **图片改为配置式上传（破坏性变更）**：`image` 类型由 `boolean` 改为 `false | RichTextImageConfig`，默认 `false`。配置 `upload` 由宿主上传返回地址，或配置 `base64: true` 直接内联 data URL；两者都未配置时不渲染图片按钮、粘贴与拖拽图片文件不生效。新增 `maxSize`（默认 10MB）与 `onError` 回调。
- **移除 `uploadImages` 延迟上传**：图片插入时即以本地预览占位（带 loading 遮罩），上传完成后自动换成正式地址；上传期间不写 `v-model`，因此 `v-model` 中不再出现 `blob:` 待上传地址。`RichTextEditorExposed` 随 `uploadImages` 一并移除，组件不再暴露 ref 方法。

迁移：原先用 `:image="true"` 的页面改为 `:image="{ upload: uploadImageApi }"` 或 `:image="{ base64: true }"`；原先调用 `ref.uploadImages(upload)` 的提交链路直接改用 `image.upload`，提交前无需再额外处理。
