<template>
  <div class="demo">
    <section>
      <h3>type / size / 形态 · 不传 type 为默认灰底</h3>
      <div class="row">
        <u-button>默认</u-button>
        <u-button v-for="t of types" :key="t" :type="t">{{ t }}</u-button>
        <u-button type="primary" size="small">小</u-button>
        <u-button type="primary" size="large">大</u-button>
        <u-button type="primary" plain>朴素</u-button>
        <u-button type="primary" text>文本</u-button>
        <u-button type="primary" circle :icon="Edit" aria-label="编辑" />
      </div>
    </section>

    <section>
      <h3>icon / loading / disabled · loading 与 disabled 均不触发 click</h3>
      <div class="row">
        <u-button type="primary" :icon="Search">搜索</u-button>
        <u-button type="primary" :icon="ArrowRight" icon-position="right">下一步</u-button>
        <u-button type="primary" :loading="saving" @click="save">保存</u-button>
        <u-button disabled>禁用</u-button>
      </div>
      <p class="tip">点击「保存」进入 1.2s 加载态，期间 click 被组件吞掉。</p>
    </section>

    <section>
      <h3>propagate=false · 阻止冒泡（弹层、表格行内常用）</h3>
      <div class="row" @click="rowClicks++">
        <u-button type="primary" :propagate="false" @click="ownClicks++">不冒泡</u-button>
        <u-button @click="ownClicks++">冒泡</u-button>
        <span>自身 {{ ownClicks }} 次 / 外层 {{ rowClicks }} 次</span>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ButtonType } from '@veltra/desktop'
import { UButton } from '@veltra/desktop'
import { ArrowRight, Edit, Search } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const types: ButtonType[] = ['primary', 'success', 'warning', 'danger', 'info']
const saving = shallowRef(false)
const ownClicks = shallowRef(0)
const rowClicks = shallowRef(0)

function save() {
  saving.value = true
  setTimeout(() => (saving.value = false), 1200)
}
</script>
