<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 悬浮卡片，内容走默认插槽，标题用 title</h3>
      <div style="position: relative; height: 280px; display: flex">
        <UAiSidePanel v-if="open" title="订单详情" style="width: 360px" @close="open = false">
          <div class="stack" style="padding: 12px">
            <strong>#A-2048</strong>
            <span>共 3 件商品 · 已支付</span>
            <div class="row">
              <UButton size="small" type="primary">发货</UButton>
              <UButton size="small" plain>打印</UButton>
            </div>
          </div>
        </UAiSidePanel>
        <UButton v-else size="small" plain @click="open = true">重新打开面板</UButton>
      </div>
      <p class="tip">close 只发事件、不改自身可见性，显隐由宿主控制。</p>
    </section>

    <section>
      <h3>tabs + v-model:active-tab · 多面板工具标签栏切换与关闭</h3>
      <div style="position: relative; height: 260px; display: flex">
        <UAiSidePanel
          v-if="tabs.length"
          v-model:active-tab="activeTab"
          :tabs="tabs"
          style="width: 520px"
          @close-tab="handleCloseTab"
          @close="tabs = []"
        >
          <div class="stack" style="padding: 12px">
            <strong>当前激活标签：{{ activeTab }}</strong>
            <span>悬停标签显示关闭按钮，点击可关闭单个标签页。</span>
          </div>
        </UAiSidePanel>
        <UButton v-else size="small" plain @click="resetTabs">重置标签页</UButton>
      </div>
      <p class="tip">
        传入 tabs 时头部自动切换为水平标签栏，溢出时出现左右滚动按钮；UAiChat
        会自动接入会话内全部面板工具。
      </p>
    </section>

    <section>
      <h3>tool-call · 工具没有 render 时兜底展示 result 原文</h3>
      <div style="position: relative; height: 200px; display: flex">
        <UAiSidePanel title="节点巡检" :tool-call="toolCall" style="width: 360px" />
      </div>
    </section>

    <section>
      <h3>fullscreen · 绝对定位铺满最近的 position: relative 容器</h3>
      <div style="position: relative; height: 320px; display: flex">
        <UAiSidePanel
          v-model:fullscreen="fullscreen"
          title="可全屏面板"
          :style="fullscreen ? undefined : 'width: 360px'"
        >
          <div class="stack" style="padding: 12px">
            <span>点右上角按钮切换全屏</span>
            <UButton size="small" plain @click="fullscreen = !fullscreen">外部切换</UButton>
          </div>
        </UAiSidePanel>
      </div>
      <p class="tip">全屏靠 absolute inset: 0，再写 width 会把右侧卡住；父级无定位时铺满整页。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type AiSidePanelTab, type ChatToolCall, UAiSidePanel } from '@veltra/ai'
import { UButton } from '@veltra/desktop'
import { ChartPie, Monitor, View } from '@veltra/icons/normal'
import { ref } from 'vue'

const open = ref(true)
const fullscreen = ref(false)

const initialTabs: AiSidePanelTab[] = [
  { key: 'preview', label: '审计报告.pdf', icon: View, status: 'success' },
  { key: 'stats', label: '季度统计报告', icon: ChartPie, status: 'success' },
  { key: 'admin', label: '编辑用户信息', icon: Monitor, status: 'running' }
]
const tabs = ref<AiSidePanelTab[]>([...initialTabs])
const activeTab = ref('preview')

const handleCloseTab = (key: string) => {
  const idx = tabs.value.findIndex((item) => item.key === key)
  if (idx === -1) return
  const next = tabs.value.filter((item) => item.key !== key)
  tabs.value = next
  if (activeTab.value === key) {
    activeTab.value = next[idx]?.key ?? next[idx - 1]?.key ?? ''
  }
}

const resetTabs = () => {
  tabs.value = [...initialTabs]
  activeTab.value = initialTabs[0]!.key
}

const toolCall: ChatToolCall = {
  id: 'call-1',
  name: 'inspectNode',
  arguments: '{"node":"worker-03"}',
  status: 'success',
  result: '{"healthy":true,"cpuPercent":28}'
}
</script>
