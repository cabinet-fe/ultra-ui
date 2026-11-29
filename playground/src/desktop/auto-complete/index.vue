<template>
  <div class="demo">
    <section>
      <h3>基础用法 · suggestions 传静态数组，按输入做包含匹配过滤</h3>
      <div class="row">
        <u-auto-complete v-model="city" :suggestions="cities" style="width: 240px" />
        <span class="hint">当前值：{{ city }}</span>
      </div>
    </section>

    <section>
      <h3>suggestions 传函数 · 入参是当前输入，返回建议列表（200ms 防抖）</h3>
      <u-auto-complete v-model="order" :suggestions="searchOrders" style="width: 240px" />
      <p class="tip">防抖 200ms；异步结果返回前下拉仍显示上一次的建议列表。</p>
    </section>

    <section>
      <h3>allow-custom="false" · 未命中的输入不再作为候选出现</h3>
      <u-auto-complete
        v-model="tag"
        :suggestions="tags"
        :allow-custom="false"
        style="width: 240px"
      />
      <p class="tip">默认 allowCustom=true 会把当前输入补进下拉首项，方便直接回车确认。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAutoComplete } from '@veltra/desktop'
import { shallowRef } from 'vue'

const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都']
const orders = ['SO-0001', 'SO-0002', 'SO-0003', 'SO-0004', 'SO-0005']
const tags = ['前端', '后端', '设计', '测试', '运维']

const city = shallowRef('')
const order = shallowRef('')
const tag = shallowRef('')

/** 类型定义里签名未写参数，但运行时第一个参数就是当前输入 */
function searchOrders(qs = '') {
  return orders.filter((item) => item.includes(qs))
}
</script>
