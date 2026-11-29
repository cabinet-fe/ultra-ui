<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定字符串</h3>
      <div class="stack" style="width: 100%">
        <UInput v-model="text" placeholder="请输入内容" />
        <UInput v-model="amount" prefix="¥" suffix="元" placeholder="0.00" />
      </div>
    </section>

    <section>
      <h3>清空按钮 · 有值即显示，clearable 关闭</h3>
      <div class="stack" style="width: 100%">
        <UInput v-model="clearable" placeholder="输入后右侧出现清除按钮" />
        <UInput
          v-model="kept"
          :clearable="false"
          suffix="元"
          placeholder="clearable=false 保留后缀"
        />
      </div>
      <p class="tip">
        清除按钮与 suffix 互斥：有值时 suffix 被清除按钮顶掉，需要常显后缀就设 clearable=false。
      </p>
    </section>

    <section>
      <h3>输入约束走原生属性 · pattern / maxlength / inputmode</h3>
      <div class="stack" style="width: 100%">
        <UInput v-model="phone" :pattern="/^\d*$/" inputmode="numeric" placeholder="仅数字" />
        <UInput v-model="nickname" :maxlength="10" placeholder="最多 10 字" />
      </div>
      <p class="tip">pattern 不匹配时直接丢弃输入：请给已有值一个能通过正则的默认值。</p>
    </section>

    <section>
      <h3>嵌入 UFormItem 自动变行式</h3>
      <UFormItem label="姓名">
        <UInput v-model="name" placeholder="行式：去边框、占满控件区" />
      </UFormItem>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UFormItem, UInput } from '@veltra/mobile'
import { shallowRef } from 'vue'

const text = shallowRef('')
const amount = shallowRef('100')
const clearable = shallowRef('可清除的内容')
const kept = shallowRef('带后缀的内容')
const phone = shallowRef('13800138000')
const nickname = shallowRef('')
const name = shallowRef('')
</script>
