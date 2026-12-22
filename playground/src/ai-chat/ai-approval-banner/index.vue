<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 回传 (id, approved)，处理完自己从数组移除</h3>
      <UAiApprovalBanner :interactions="approvals" @respond="respond" />
      <p class="tip">interactions 为空数组时整条横幅不渲染；组件不自动清除已处理项。</p>
    </section>

    <section>
      <h3>filter-unlinked · 默认 true，只展示未绑定 callId 的会话级审批</h3>
      <div class="stack">
        <UAiApprovalBanner :interactions="mixed" @respond="respondMixed" />
        <UAiApprovalBanner :interactions="mixed" :filter-unlinked="false" @respond="respondMixed" />
      </div>
      <p class="tip">带 callId 的审批通常由工具卡内联确认，这里过滤掉避免重复弹两张。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatApprovalInteraction, UAiApprovalBanner } from '@veltra/ai'
import { ref } from 'vue'

const approvals = ref<ChatApprovalInteraction[]>([
  {
    id: 'rpc-1',
    kind: 'approval',
    payload: { approvalId: 'a1', toolName: 'syncDatabase', reason: '执行生产库只读索引同步' }
  },
  {
    id: 'rpc-2',
    kind: 'approval',
    payload: { approvalId: 'a2', toolName: 'publishPackage', reason: '推送预览版本至内部仓库' }
  }
])

const mixed = ref<ChatApprovalInteraction[]>([
  {
    id: 'rpc-m1',
    kind: 'approval',
    payload: { approvalId: 'm1', toolName: 'runMigration', reason: '未关联 callId，默认展示' }
  },
  {
    id: 'rpc-m2',
    kind: 'approval',
    callId: 'call-linked-88',
    payload: {
      approvalId: 'm2',
      callId: 'call-linked-88',
      toolName: 'deleteFile',
      reason: '已关联 callId，过滤后隐藏'
    }
  }
])

const respond = (id: string) => (approvals.value = approvals.value.filter((item) => item.id !== id))
const respondMixed = (id: string) => (mixed.value = mixed.value.filter((item) => item.id !== id))
</script>
