<template>
  <div class="demo">
    <section>
      <h3>基础用法 · user 气泡展示附件，assistant 气泡渲染 markdown 与操作区</h3>
      <div class="stack" style="width: 100%">
        <UAiBubble :message="userMessage" />
        <UAiBubble :message="assistantMessage" is-last :duration-ms="3200" />
      </div>
      <p class="tip">
        操作区（用时 / 复制 / 重新生成）只在 is-last 且 status 为 done、error、aborted 时出现。
      </p>
    </section>

    <section>
      <h3>Markdown 全元素与平滑流式渲染</h3>
      <div style="display: flex; gap: 8px; margin-bottom: 12px">
        <UButton size="small" type="primary" :disabled="streamPlaying" @click="playStream">
          {{ streamPlaying ? '流式输出中…' : '播放流式演示' }}
        </UButton>
        <UButton size="small" plain @click="showFullShowcase">显示完整内容</UButton>
      </div>
      <div class="stack" style="width: 100%">
        <UAiBubble :message="showcaseMessage" :is-last="!streamPlaying" />
      </div>
    </section>

    <section>
      <h3>#actions · 替换默认操作区</h3>
      <UAiBubble :message="assistantMessage" is-last>
        <template #actions="{ copied, copy }">
          <UButton size="small" plain @click="copy">{{ copied ? '已复制' : '复制全文' }}</UButton>
        </template>
      </UAiBubble>
    </section>

    <section>
      <h3>status · 流式 / 出错 / 中途停止</h3>
      <div class="stack" style="width: 100%">
        <UAiBubble :message="streamingMessage" is-last />
        <UAiBubble :message="errorMessage" :show-actions="false" />
        <UAiBubble :message="abortedMessage" :show-actions="false" />
      </div>
      <p class="tip">
        流式只需把 status 置为 streaming 并持续追加 text part（或传入
        :content），增量渲染节流由组件负责； error / aborted 会在正文下方给出状态文案。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import {
  type ChatAssistantMessage,
  type ChatMessage,
  type ChatTextPart,
  UAiBubble
} from '@veltra/ai'
import { UButton } from '@veltra/desktop'
import { onBeforeUnmount, reactive, ref } from 'vue'

import { createSampleAttachments } from '../demo-attachments'

const userMessage: ChatMessage = {
  id: 'u-1',
  role: 'user',
  content: '这两张草图里的分层怎么拆？',
  attachments: createSampleAttachments().slice(0, 2)
}

const assistantMessage: ChatAssistantMessage = {
  id: 'a-1',
  role: 'assistant',
  status: 'done',
  parts: [
    {
      type: 'text',
      id: 't-1',
      text: [
        '按三层拆：',
        '',
        '- **接入层**：只做协议转换',
        '- **领域层**：承载用例',
        '- **基础设施层**：实现外部依赖'
      ].join('\n')
    }
  ]
}

const FULL_SHOWCASE = [
  '# Smooth-Mark 渲染能力总览',
  '',
  '支持 **加粗**、*斜体*、~~删除线~~、`inline code`、[安全外链](https://example.com) 与行内公式 $E = mc^2$。',
  '',
  '> 这是一段引用说明，用来验证左强调条与柔和底色。',
  '> > 支持嵌套引用，层级呼吸感自然。',
  '',
  '## 列表与任务清单',
  '',
  '- 第一层要点',
  '  - 第二层说明',
  '    - 第三层细节',
  '- [x] 完成 `smooth-mark` 增量解析接入',
  '- [x] 移除旧版 `markstream-vue` 样式兼容代码',
  '- [ ] 接入可选语法高亮插件',
  '',
  '1. 第一步：解析增量 AST',
  '2. 第二步：冻结已闭合块引用',
  '3. 第三步：平滑入场新内容',
  '',
  '## GFM 表格（悬停复制为标准 Markdown 语法）',
  '',
  '| 组件 | 对齐测试 | 数值 | 说明 | 备注 | 额外列测试横向滚动提示 |',
  '| :--- | :---: | ---: | :--- | :--- | :--- |',
  '| `MdTable` | **居中** | 1,024 | 含 `a \\| b` 转义测试 | [文档](https://example.com) | 窄屏可左右滑动查看 |',
  '| `MdCodeBlock` | *斜体* | 256 | ~~旧实现~~ → 新组件 | 行数徽标 | 换行与折叠 |',
  '| `MdCallout` | 7 类 | 42 | 语义图标与柔和色阶 | 中文标题 | 响应式暗色 |',
  '',
  '## 代码块（换行 / 折叠 / 复制）',
  '',
  '```ts',
  "import { createMarkdownEngine, gfm, math } from 'smooth-mark'",
  '',
  'export function createAiStream() {',
  '  const engine = createMarkdownEngine({',
  '    extensions: [gfm(), math()],',
  "    inlineUnclosed: 'optimistic',",
  '    trackPatches: false',
  '  })',
  '',
  '  let prev = ""',
  '  return (next: string) => {',
  '    if (next.startsWith(prev)) {',
  '      engine.write(next.slice(prev.length))',
  '    } else {',
  '      engine.reset()',
  '      engine.write(next)',
  '    }',
  '    prev = next',
  '    return engine.nodes.slice()',
  '  }',
  '}',
  '```',
  '',
  '## 提示容器与公式',
  '',
  '::: tip 最佳实践',
  '闭合块保持稳定引用，流式追加时不会抖动或重播动画。',
  ':::',
  '',
  '::: warning',
  '默认不启用 raw `html()`，避免不可信内容注入。',
  ':::',
  '',
  '$$',
  '\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}',
  '$$',
  '',
  '## 图片预览与失败兜底',
  '',
  '![有效 SVG 被安全策略拦截应显示纯文本](data:image/svg+xml;base64,PHN2Zz4=)',
  '',
  '![示例图片](https://invalid.example.invalid/not-found.png)'
].join('\n')

const showcaseTextPart = reactive<ChatTextPart>({
  type: 'text',
  id: 't-showcase',
  text: FULL_SHOWCASE
})

const showcaseMessage = reactive<ChatAssistantMessage>({
  id: 'a-showcase',
  role: 'assistant',
  status: 'done',
  parts: [showcaseTextPart]
})

const streamPlaying = ref(false)
let streamTimer: ReturnType<typeof setInterval> | undefined

const stopStream = () => {
  clearInterval(streamTimer)
  streamTimer = undefined
  streamPlaying.value = false
}

const showFullShowcase = () => {
  stopStream()
  showcaseMessage.status = 'done'
  showcaseTextPart.text = FULL_SHOWCASE
}

const playStream = () => {
  stopStream()
  showcaseMessage.id = `a-showcase-${Date.now()}`
  showcaseTextPart.text = ''
  showcaseMessage.status = 'streaming'
  streamPlaying.value = true
  let cursor = 0
  streamTimer = setInterval(() => {
    cursor = Math.min(cursor + 18, FULL_SHOWCASE.length)
    showcaseTextPart.text = FULL_SHOWCASE.slice(0, cursor)
    if (cursor >= FULL_SHOWCASE.length) {
      showcaseMessage.status = 'done'
      stopStream()
    }
  }, 45)
}

onBeforeUnmount(stopStream)

const streamingMessage: ChatAssistantMessage = {
  id: 'a-stream',
  role: 'assistant',
  status: 'streaming',
  parts: [{ type: 'text', id: 't-stream', text: '正在按段落流式输出，' }]
}

const errorMessage: ChatAssistantMessage = {
  id: 'a-error',
  role: 'assistant',
  status: 'error',
  parts: [{ type: 'text', id: 't-error', text: '已生成的内容会保留。' }]
}

const abortedMessage: ChatAssistantMessage = {
  id: 'a-aborted',
  role: 'assistant',
  status: 'aborted',
  parts: [{ type: 'text', id: 't-aborted', text: '回答在生成中途被停止。' }]
}
</script>
