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
import { type ChatToolCall, UAiSidePanel } from '@veltra/ai'
import { UButton } from '@veltra/desktop'
import { ref } from 'vue'

const open = ref(true)
const fullscreen = ref(false)

const toolCall: ChatToolCall = {
  id: 'call-1',
  name: 'inspectNode',
  arguments: '{"node":"worker-03"}',
  status: 'success',
  result: '{"healthy":true,"cpuPercent":28}'
}
</script>
