<template>
  <div class="demo">
    <section>
      <h3>基础用法 · user 气泡展示附件，assistant 气泡渲染 markdown 与操作区</h3>
      <div class="stack" style="width: 100%">
        <UAiBubble :message="userMessage" />
        <UAiBubble :message="assistantMessage" is-last :duration="3200" />
      </div>
      <p class="tip">
        操作区（用时 / 复制 / 重新生成）只在 is-last 且 status 为 done、error、aborted 时出现。
      </p>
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
        流式只需把 status 置为 streaming 并持续改写 message.content，增量渲染节流由组件负责； error
        / aborted 会在正文下方给出状态文案。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatMessage, UAiBubble } from '@veltra/ai'
import { UButton } from '@veltra/desktop'

import { createSampleAttachments } from '../demo-attachments'

const userMessage: ChatMessage = {
  id: 'u-1',
  role: 'user',
  content: '这两张草图里的分层怎么拆？',
  attachments: createSampleAttachments().slice(0, 2)
}

const assistantMessage: ChatMessage = {
  id: 'a-1',
  role: 'assistant',
  status: 'done',
  content: [
    '按三层拆：',
    '',
    '- **接入层**：只做协议转换',
    '- **领域层**：承载用例',
    '- **基础设施层**：实现外部依赖'
  ].join('\n')
}

const streamingMessage: ChatMessage = {
  id: 'a-stream',
  role: 'assistant',
  status: 'streaming',
  content: '正在按段落流式输出，'
}

const errorMessage: ChatMessage = {
  id: 'a-error',
  role: 'assistant',
  status: 'error',
  content: '已生成的内容会保留。'
}

const abortedMessage: ChatMessage = {
  id: 'a-aborted',
  role: 'assistant',
  status: 'aborted',
  content: '回答在生成中途被停止。'
}
</script>
