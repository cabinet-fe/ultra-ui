<template>
  <div class="demo">
    <section>
      <h3>基础形态 · 标题 + 3 行段落</h3>
      <USkeleton />
    </section>

    <section>
      <h3>avatar / rows / button / round · 骨架组合</h3>
      <div class="stack">
        <USkeleton avatar :rows="2" />
        <USkeleton :title="false" :paragraph="false" button round />
        <USkeleton :title="false" :paragraph="false" button />
      </div>
      <p class="tip">title / paragraph 默认均为 true，只保留按钮时要同时关掉。</p>
    </section>

    <section>
      <h3>loading · false 时渲染默认插槽真实内容</h3>
      <USkeleton :loading="loading" animated avatar :rows="2">
        <UText as="title">春江花月夜</UText>
        <UText>春江潮水连海平，海上明月共潮生。</UText>
        <UText>滟滟随波千万里，何处春江无月明。</UText>
      </USkeleton>
      <UButton size="small" @click="loading = !loading">
        {{ loading ? '显示内容' : '显示骨架' }}
      </UButton>
      <p class="tip">loading 默认 true；animated 控制呼吸动画，默认关闭。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, USkeleton, UText } from '@veltra/mobile'
import { shallowRef } from 'vue'

const loading = shallowRef(true)
</script>
