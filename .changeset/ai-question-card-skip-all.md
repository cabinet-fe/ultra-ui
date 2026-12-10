---
'@veltra/ai': patch
---

`UAiQuestionCard` 的「跳过」改为放弃整组提问：点击后不再只跳过当前题并翻到下一题，而是不回答全部问题，立即提交。

- 跳过时 `submit` 派发的 `answers` 每一项都是 `{ question, answer: '', skipped: true }`，此前已作答的内容不保留。
- 「提交」仍要求全部题作答完成，不再有「部分题作答、部分题跳过」的结果。

迁移：此前靠逐题点「跳过」拿到的混合结果没有了；`answers` 全部带 `skipped: true` 即表示用户放弃了整组提问。
