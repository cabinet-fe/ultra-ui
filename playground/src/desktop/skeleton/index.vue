<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 默认标题 + 3 行段落占位</h3>
      <u-skeleton style="max-width: 360px" />
    </section>

    <section>
      <h3>avatar / rows / button · 常见组合形态</h3>
      <div class="stack">
        <u-skeleton avatar :rows="2" style="max-width: 360px" />
        <u-skeleton :title="false" :paragraph="false" button round style="max-width: 120px" />
      </div>
    </section>

    <section>
      <h3>loading / animated · 加载完成渲染插槽内容</h3>
      <div class="row" style="margin-bottom: 12px">
        <u-button size="small" @click="loading = !loading">切换加载态</u-button>
      </div>
      <u-skeleton :loading="loading" animated avatar :rows="2" style="max-width: 360px">
        <p style="margin: 0"><strong>春江花月夜</strong> 春江潮水连海平，海上明月共潮生。</p>
      </u-skeleton>
      <p class="tip">loading 为 true 时才渲染占位，否则直接渲染默认插槽；animated 默认关闭。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, USkeleton } from '@veltra/desktop'
import { shallowRef } from 'vue'

const loading = shallowRef(true)
</script>
