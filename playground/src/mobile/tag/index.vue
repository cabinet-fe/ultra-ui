<template>
  <div class="demo">
    <section>
      <h3>type · 语义色（不传为默认灰底）</h3>
      <div class="row">
        <UTag>默认</UTag>
        <UTag type="primary">主题</UTag>
        <UTag type="success">成功</UTag>
        <UTag type="warning">警告</UTag>
        <UTag type="danger">危险</UTag>
        <UTag type="info">信息</UTag>
      </div>
    </section>

    <section>
      <h3>dark / round / size · 形态与尺寸</h3>
      <div class="row">
        <UTag type="primary" dark>深色</UTag>
        <UTag type="success" dark>深色</UTag>
        <UTag type="primary" round>圆角</UTag>
        <UTag size="small">small</UTag>
        <UTag size="default">default</UTag>
        <UTag size="large">large</UTag>
      </div>
      <p class="tip">size 不传时在表单内继承表单尺寸，否则为 default。</p>
    </section>

    <section>
      <h3>closable · @close 由业务移除数据</h3>
      <div class="row">
        <UTag
          v-for="(tag, index) in tags"
          :key="tag.name"
          :type="tag.type"
          closable
          @close="tags.splice(index, 1)"
        >
          {{ tag.name }}
        </UTag>
        <UButton v-if="!tags.length" size="small" @click="reset">恢复</UButton>
      </div>
      <p class="tip">
        组件只派发 close 不自行隐藏，不移除数据标签会一直留着；关闭钮热区已扩到 44×44。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UTag } from '@veltra/mobile'
import type { ColorType } from '@veltra/utils'
import { ref } from 'vue'

const initial: Array<{ name: string; type?: ColorType }> = [
  { name: '默认' },
  { name: '标签 1', type: 'primary' },
  { name: '标签 2', type: 'success' },
  { name: '标签 3', type: 'info' }
]

const tags = ref([...initial])

const reset = () => (tags.value = [...initial])
</script>
