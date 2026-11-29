<template>
  <div class="demo">
    <section>
      <h3>基础用法 · container 传滚动容器，滚动联动高亮、点击平滑定位</h3>
      <div class="row" style="align-items: flex-start">
        <div ref="box" style="flex: 1; height: 220px; overflow-y: auto">
          <div v-for="s in sections" :id="s.id" :key="s.id" style="height: 140px">
            <h4>{{ s.title }}</h4>
          </div>
        </div>
        <u-anchor v-model:current="current" :container="box">
          <u-anchor-item v-for="s in sections" :key="s.id" :href="`#${s.id}`" :title="s.title" />
        </u-anchor>
      </div>
      <p class="tip">容器需自带高度与 overflow-y: auto；不传 container 时监听 window 滚动。</p>
    </section>

    <section>
      <h3>offset · 点击定位与高亮判定共用同一偏移</h3>
      <div class="row" style="align-items: flex-start">
        <div ref="box2" style="flex: 1; height: 200px; overflow-y: auto">
          <div v-for="s in sections" :id="`${s.id}-2`" :key="s.id" style="height: 140px">
            <h4>{{ s.title }}</h4>
          </div>
        </div>
        <u-anchor v-model:current="current2" :container="box2" :offset="60" @change="last = $event">
          <u-anchor-item v-for="s in sections" :key="s.id" :href="`#${s.id}-2`" :title="s.title" />
        </u-anchor>
      </div>
      <p class="tip">
        offset 60 表示命中线距容器顶部 60px；change 回传当前 href：{{ last || '—' }}
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAnchor, UAnchorItem } from '@veltra/desktop'
import { shallowRef, useTemplateRef } from 'vue'

const sections = [
  { id: 'a-overview', title: '概述' },
  { id: 'a-install', title: '安装' },
  { id: 'a-api', title: 'API 说明' },
  { id: 'a-faq', title: '常见问题' }
]

const box = useTemplateRef<HTMLDivElement>('box')
const box2 = useTemplateRef<HTMLDivElement>('box2')
const current = shallowRef<string>()
const current2 = shallowRef<string>()
const last = shallowRef('')
</script>
