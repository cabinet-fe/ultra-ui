<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model:current 控制当前步，已完成步显示对勾</h3>
      <u-steps v-model:current="current" :items="items" />
      <div class="row" style="margin-top: 12px">
        <u-button size="small" :disabled="current === 0" @click="step(-1)">上一步</u-button>
        <u-button
          size="small"
          type="primary"
          :disabled="current === items.length - 1"
          @click="step(1)"
        >
          下一步
        </u-button>
      </div>
    </section>

    <section>
      <h3>align-center · 圆点与文案在步骤格内居中</h3>
      <u-steps v-model:current="current" align-center :items="items" />
    </section>

    <section>
      <h3>direction="vertical" · #content 自定义文案，desc 等业务字段自行渲染</h3>
      <u-steps
        v-model:current="current"
        direction="vertical"
        :items="items"
        style="max-width: 420px"
      >
        <template #content="{ item }">
          <b>{{ item.label }}</b>
          <div style="color: var(--u-text-color-second); font-size: 12px">{{ item.desc }}</div>
        </template>
      </u-steps>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, USteps } from '@veltra/desktop'
import { shallowRef } from 'vue'

// 不传 current 时所有步骤都会按「已完成」渲染，这里从第 2 步开始演示
const current = shallowRef(1)

const items = [
  { label: '填写资料', desc: '姓名、手机号与基础信息' },
  { label: '验证身份', desc: '短信或邮箱验证码' },
  { label: '确认提交', desc: '核对信息后进入审核' },
  { label: '完成', desc: '流程结束，等待结果' }
]

function step(delta: number) {
  current.value = Math.min(Math.max(current.value + delta, 0), items.length - 1)
}
</script>
