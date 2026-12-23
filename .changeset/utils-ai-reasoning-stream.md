---
"@veltra/utils": minor
---

新增 OpenAI Chat / Responses 协议的思考内容（`reasoning`）回传与 `onToolCallDelta` 工具调用参数分片回调，并在 SSE 泵取结束时 flush 残余多字节字符与尾行。
