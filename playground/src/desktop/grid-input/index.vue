<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 默认 6 格、分隔符 -，v-model 是拼好的字符串</h3>
      <u-grid-input v-model="code" />
      <p class="tip">值：{{ code || '（空）' }}；默认不接受 0（zero=false，每格只能 1~9）。</p>
    </section>

    <section>
      <h3>length / separator · 自定义格数与分隔符</h3>
      <div class="row">
        <u-grid-input v-model="short" :length="4" separator="" />
        <u-grid-input v-model="spaced" :length="4" separator=" " />
      </div>
      <p class="tip">separator 参与拼接，也用于把回显值拆回各格；置空即逐字符切分。</p>
    </section>

    <section>
      <h3>zero · 验证码场景放开 0~9</h3>
      <u-grid-input v-model="otp" :length="6" separator="" zero />
    </section>

    <section>
      <h3>带分隔符的初始值会正确拆分回显</h3>
      <u-grid-input v-model="echo" :length="6" separator="-" />
      <p class="tip">回显值必须与 separator 一致（如 '1-2-3-4-5-6'），否则整体被当成一格。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UGridInput } from '@veltra/desktop'
import { shallowRef } from 'vue'

const code = shallowRef('')
const short = shallowRef('')
const spaced = shallowRef('')
const otp = shallowRef('')
const echo = shallowRef('1-2-3-4-5-6')
</script>
