<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 回传 (rpcId, approved)，处理完自己从数组移除</h3>
      <UAiApprovalBanner :approvals="approvals" @respond="respond" />
      <p class="tip">approvals 为空数组时整条横幅不渲染；组件不自动清除已处理项。</p>
    </section>

    <section>
      <h3>filter-unlinked · 默认 true，只展示未绑定 callId 的会话级审批</h3>
      <div class="stack">
        <UAiApprovalBanner :approvals="mixed" @respond="respondMixed" />
        <UAiApprovalBanner :approvals="mixed" :filter-unlinked="false" @respond="respondMixed" />
      </div>
      <p class="tip">带 callId 的审批通常由工具卡内联确认，这里过滤掉避免重复弹两张。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatPendingApproval, UAiApprovalBanner } from '@veltra/ai'
import { ref } from 'vue'

const approvals = ref<ChatPendingApproval[]>([
  { approvalId: 'a1', rpcId: 'rpc-1', toolName: 'syncDatabase', reason: '执行生产库只读索引同步' },
  { approvalId: 'a2', rpcId: 'rpc-2', toolName: 'publishPackage', reason: '推送预览版本至内部仓库' }
])

const mixed = ref<ChatPendingApproval[]>([
  {
    approvalId: 'm1',
    rpcId: 'rpc-m1',
    toolName: 'runMigration',
    reason: '未关联 callId，默认展示'
  },
  {
    approvalId: 'm2',
    rpcId: 'rpc-m2',
    callId: 'call-linked-88',
    toolName: 'deleteFile',
    reason: '已关联 callId，过滤后隐藏'
  }
])

const respond = (rpcId: string) =>
  (approvals.value = approvals.value.filter((item) => item.rpcId !== rpcId))
const respondMixed = (rpcId: string) =>
  (mixed.value = mixed.value.filter((item) => item.rpcId !== rpcId))
</script>
