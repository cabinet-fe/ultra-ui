<template>
  <div class="demo">
    <section>
      <h3>基础用法 · messages 按用户消息切轮，工具与思考收进过程行</h3>
      <div
        style="
          height: 420px;
          border: 1px solid var(--u-border-color);
          border-radius: var(--u-radius-large);
          overflow: hidden;
        "
      >
        <UAiMessageList :messages="messages" :tools="tools" :welcome="welcome" />
      </div>
      <p class="tip">
        组件自身 height: 100%，必须由父容器给出明确高度才会滚动；轮次 ≥3
        且可滚动时左侧自动出现圆点导航。
      </p>
    </section>

    <section>
      <h3>running · 生成中（底部工作栏计时，末轮行内实时展示当前步骤）</h3>
      <div
        style="
          height: 320px;
          border: 1px solid var(--u-border-color);
          border-radius: var(--u-radius-large);
          overflow: hidden;
        "
      >
        <UAiMessageList :messages="streamingMessages" :tools="tools" running />
      </div>
    </section>

    <section>
      <h3>readonly / show-welcome / show-navigator · 只读回放</h3>
      <div
        style="
          height: 320px;
          border: 1px solid var(--u-border-color);
          border-radius: var(--u-radius-large);
          overflow: hidden;
        "
      >
        <UAiMessageList :messages="messages" readonly :show-navigator="false" />
      </div>
      <p class="tip">
        readonly 下 welcome 不可点击、不出现重新生成；ref 暴露 scrollToLatest / jumpToTurn。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatMessage, type ChatToolMeta, UAiMessageList } from '@veltra/ai'

import { createSampleImageAttachment } from '../demo-attachments'

const tools: ChatToolMeta[] = [
  { name: 'searchDocs', label: '检索文档' },
  { name: 'openAdminPage', label: '打开后台页面', renderTo: 'panel' }
]

const welcome = ['总结 @veltra/ai 的独立组件清单', '如何监听 open-panel 事件？']

const messages: ChatMessage[] = [
  {
    id: 'turn-1',
    role: 'user',
    content: '看下这张架构图，样式是怎么进的？',
    attachments: [createSampleImageAttachment('blue')]
  },
  {
    id: 'a-1',
    role: 'assistant',
    status: 'done',
    reasoning: '定位 exports 与 sideEffects 规则…',
    content: '组件内置 `import "./style"`，按需导入即自动带上样式。',
    toolCalls: [
      {
        id: 'tc-1',
        name: 'searchDocs',
        arguments: '{"query":"sideEffects"}',
        status: 'success',
        result: '{"matched":true}'
      }
    ]
  },
  { id: 'turn-2', role: 'user', content: 'renderTo: "panel" 的工具怎么展示？' },
  {
    id: 'a-2',
    role: 'assistant',
    status: 'done',
    content: '卡片里留「查看面板」入口，点击向外 emit `open-panel(toolCallId)`。',
    toolCalls: [
      {
        id: 'tc-2',
        name: 'openAdminPage',
        arguments: '{"page":"order-list"}',
        status: 'success',
        result: '{"opened":true}'
      }
    ]
  },
  { id: 'turn-3', role: 'user', content: '高度和圆点导航怎么配合？' },
  {
    id: 'a-3',
    role: 'assistant',
    status: 'done',
    content: '父级给出明确高度，轮次够多且溢出时导航才出现。'
  }
]

const streamingMessages: ChatMessage[] = [
  { id: 's-1', role: 'user', content: '帮我梳理流式渲染要点。' },
  {
    id: 's-2',
    role: 'assistant',
    status: 'streaming',
    reasoning: '先确认节流与终态判定…',
    content: '1. 增量改写 content'
  }
]
</script>
