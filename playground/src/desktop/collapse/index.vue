<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定展开项的 value 数组，可同时展开多个</h3>
      <u-collapse v-model="basic">
        <u-collapse-item value="design" title="设计原则">一致性、反馈性与可控性。</u-collapse-item>
        <u-collapse-item value="nav" title="导航模式">层级浅用顶部，层级深用侧栏。</u-collapse-item>
        <u-collapse-item value="form" title="表单交互">统一尺寸 token 与间距。</u-collapse-item>
      </u-collapse>
      <p class="tip">展开项：{{ basic.join('、') || '无' }}</p>
    </section>

    <section>
      <h3>accordion · 一次只展开一项，modelValue 变成单值</h3>
      <u-collapse v-model="single" accordion>
        <u-collapse-item value="1" title="第一项">展开其它项会自动收起当前项。</u-collapse-item>
        <u-collapse-item value="2" title="第二项">再次点击当前项可收起。</u-collapse-item>
        <u-collapse-item value="3" title="第三项">手风琴模式下初始只展开第一项。</u-collapse-item>
      </u-collapse>
    </section>

    <section>
      <h3>#header 插槽 · 作用域 isActive 指示展开态，展开图标由组件渲染</h3>
      <u-collapse v-model="header">
        <u-collapse-item value="account">
          <template #header="{ isActive }">
            账户信息
            <span style="font-size: 12px; color: var(--u-text-color-second)">
              {{ isActive ? '已展开' : '已收起' }}
            </span>
          </template>
          头像、昵称与绑定手机。
        </u-collapse-item>
        <u-collapse-item value="notify" title="通知偏好">邮件与站内信开关。</u-collapse-item>
      </u-collapse>
    </section>

    <section>
      <h3>disabled 与 default-collapse-all（默认 false，即全部展开）</h3>
      <u-collapse default-collapse-all>
        <u-collapse-item value="1" title="正常项">可正常展开。</u-collapse-item>
        <u-collapse-item value="2" title="禁用项" disabled>点击与键盘均不切换。</u-collapse-item>
      </u-collapse>
      <p class="tip">
        不传 v-model 初始值时默认全部展开；default-collapse-all 改为全部收起（如上）。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCollapse, UCollapseItem } from '@veltra/desktop'
import type { CollapseModelValue } from '@veltra/desktop'
import { shallowRef } from 'vue'

const basic = shallowRef<string[]>(['design'])
const single = shallowRef<CollapseModelValue>('1')
const header = shallowRef<CollapseModelValue>(['account'])
</script>
