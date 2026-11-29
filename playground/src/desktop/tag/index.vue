<template>
  <div class="demo">
    <section>
      <h3>type · 语义色，不传为默认灰边标签</h3>
      <div class="row">
        <u-tag>默认</u-tag>
        <u-tag v-for="type of types" :key="type" :type="type">{{ type }}</u-tag>
      </div>
    </section>

    <section>
      <h3>dark / round / size · 形态</h3>
      <div class="row">
        <u-tag type="primary" dark>深色</u-tag>
        <u-tag type="success" round>圆形</u-tag>
        <u-tag size="small">小</u-tag>
        <u-tag size="default">中</u-tag>
        <u-tag size="large">大</u-tag>
      </div>
      <p class="tip">size 可被 UForm 统一下发，单独使用时默认 default。</p>
    </section>

    <section>
      <h3>closable · 只抛 close 事件，删不删数据由业务决定</h3>
      <div class="row">
        <u-tag
          v-for="(item, index) of tags"
          :key="item.name"
          :type="item.type"
          closable
          @close="tags.splice(index, 1)"
        >
          {{ item.name }}
        </u-tag>
      </div>
      <p class="tip">组件不会自行隐藏，需在 @close 里移除数据源，否则标签仍然存在。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ColorType } from '@veltra/desktop'
import { UTag } from '@veltra/desktop'
import { reactive } from 'vue'

const types: ColorType[] = ['primary', 'info', 'success', 'warning', 'danger']

const tags = reactive<Array<{ name: string; type?: ColorType }>>([
  { name: '默认' },
  { name: 'Tag 1', type: 'primary' },
  { name: 'Tag 2', type: 'success' },
  { name: 'Tag 3', type: 'warning' }
])
</script>
