<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定已展开项的 value 数组</h3>
      <UCollapse v-model="actives">
        <UCollapseItem
          v-for="item of items"
          :key="item.value"
          :value="item.value"
          :title="item.title"
          :disabled="item.disabled"
        >
          {{ item.content }}
        </UCollapseItem>
      </UCollapse>
      <p class="tip">disabled 项不可展开；不传 v-model 时默认全部展开。</p>
    </section>

    <section>
      <h3>accordion · 手风琴模式，v-model 为单值，展开一项自动收起上一项</h3>
      <UCollapse v-model="current" accordion>
        <UCollapseItem
          v-for="item of items"
          :key="item.value"
          :value="item.value"
          :title="item.title"
        >
          {{ item.content }}
        </UCollapseItem>
      </UCollapse>
    </section>

    <section>
      <h3>default-collapse-all · 初始全部收起</h3>
      <UCollapse v-model="empty" default-collapse-all>
        <UCollapseItem value="a" title="第一项">内容 A</UCollapseItem>
        <UCollapseItem value="b" title="第二项">内容 B</UCollapseItem>
      </UCollapse>
      <p class="tip">只在外部未给初值时生效；v-model 已含展开项时以 v-model 为准。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCollapse, UCollapseItem } from '@veltra/mobile'
import { shallowRef } from 'vue'

const items = [
  { value: '1', title: '订单管理', content: '查看全部订单、待付款与待收货。' },
  { value: '2', title: '地址管理', content: '新增、编辑与删除收货地址。' },
  { value: '3', title: '账号安全（禁用）', content: '修改密码与绑定手机。', disabled: true }
]

const actives = shallowRef<(string | number)[]>(['1'])
const current = shallowRef<string | number>('1')
const empty = shallowRef<(string | number)[]>([])
</script>
