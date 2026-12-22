<template>
  <div class="demo">
    <section>
      <h3>基础用法 · steps 数组（思考步 + 工具步）聚合成一行可展开的过程摘要</h3>
      <UAiStepGroup :steps="settledSteps" :tools="tools" />
      <p class="tip">每个步骤都挂所属 message；工具步的 toolCall 决定图标、摘要与状态色。</p>
    </section>

    <section>
      <h3>live · 进行中显示走马灯，遇到待确认自动展开</h3>
      <UAiStepGroup :steps="liveSteps" :tools="tools" live @respond="respond" />
      <p class="tip">
        允许 / 拒绝按钮在展开列表内的卡片头上，收起即不可达，因此 live 下必传 @respond 改状态。
      </p>
    </section>

    <section>
      <h3>end-status · 段落异常收尾（正常结束不传）</h3>
      <div class="stack" style="width: 100%">
        <UAiStepGroup :steps="settledSteps" :tools="tools" end-status="error" />
        <UAiStepGroup :steps="settledSteps" :tools="tools" end-status="aborted" />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import {
  type AiStepItem,
  type ChatAssistantMessage,
  type ChatReasoningPart,
  type ChatToolCall,
  type ChatToolMeta,
  UAiStepGroup
} from '@veltra/ai'
import { ref } from 'vue'

const tools: ChatToolMeta[] = [
  { name: 'searchDocs', label: '检索文档' },
  { name: 'deleteFile', label: '删除文件' }
]

const reasoningPart: ChatReasoningPart = {
  type: 'reasoning',
  id: 'r-1',
  text: '先检索组件导出边界，再清理过期缓存。',
  durationMs: 1800
}

const call = (id: string, name: string, status: ChatToolCall['status']): ChatToolCall => ({
  id,
  name,
  arguments: '{"path":"/tmp/stale-cache.json"}',
  status
})

const searchCall = call('tc-1', 'searchDocs', 'success')

const msg: ChatAssistantMessage = {
  id: 'm-1',
  role: 'assistant',
  status: 'done',
  parts: [
    reasoningPart,
    { type: 'tool', id: searchCall.id, toolCall: searchCall },
    { type: 'text', id: 't-1', text: '已完成检查。' }
  ]
}

const settledSteps: AiStepItem[] = [
  { key: 's-reason', kind: 'reasoning', part: reasoningPart, message: msg },
  { key: 's-search', kind: 'tool', message: msg, toolCall: searchCall }
]

const liveReasoningPart: ChatReasoningPart = {
  type: 'reasoning',
  id: 'r-live',
  text: '先检索组件导出边界，再清理过期缓存。',
  streaming: false,
  durationMs: 1200
}

const confirmCall = call('tc-confirm', 'deleteFile', 'awaiting-confirm')

const liveMsg: ChatAssistantMessage = {
  id: 'm-live',
  role: 'assistant',
  status: 'streaming',
  parts: [liveReasoningPart, { type: 'tool', id: confirmCall.id, toolCall: confirmCall }]
}

// live 演示：末步待确认，点允许/拒绝后由 respond 改状态
const liveSteps = ref<AiStepItem[]>([
  { key: 'l-reason', kind: 'reasoning', part: liveReasoningPart, message: liveMsg },
  { key: 'l-tool', kind: 'tool', message: liveMsg, toolCall: confirmCall }
])

const respond = (id: string, approved: boolean) => {
  for (const step of liveSteps.value) {
    if (step.kind !== 'tool' || step.toolCall.id !== id) continue
    step.toolCall.status = approved ? 'success' : 'rejected'
  }
}
</script>
