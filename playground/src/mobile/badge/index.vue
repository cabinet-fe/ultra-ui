<template>
  <div class="demo">
    <section>
      <h3>基础用法 · value 叠加在内容右上角</h3>
      <div class="row">
        <UBadge :value="5">
          <UButton size="small">消息</UButton>
        </UBadge>
        <UBadge dot>
          <UButton size="small" circle :icon="Bell" aria-label="通知" />
        </UBadge>
      </div>
      <p class="tip">
        dot 为纯圆点并忽略 value；value 与 dot 都不传仍会渲染一个空角标，需要消失请用 hidden。
      </p>
    </section>

    <section>
      <h3>type / color · 语义色与自定义背景色</h3>
      <div class="row">
        <UBadge :value="8" type="primary">
          <UButton size="small">primary</UButton>
        </UBadge>
        <UBadge :value="8" type="success">
          <UButton size="small">success</UButton>
        </UBadge>
        <UBadge :value="8" color="var(--u-color-warning)">
          <UButton size="small">color</UButton>
        </UBadge>
      </div>
    </section>

    <section>
      <h3>max / size / hidden</h3>
      <div class="row">
        <UBadge :value="200">
          <UButton size="small">默认 99+</UButton>
        </UBadge>
        <UBadge :value="200" :max="999">
          <UButton size="small">999+</UButton>
        </UBadge>
        <UBadge :value="8" size="small">
          <UButton size="small">small</UButton>
        </UBadge>
        <UBadge :value="8" hidden>
          <UButton size="small">hidden</UButton>
        </UBadge>
      </div>
      <p class="tip">hidden 直接不渲染角标节点；max 只对数字 value 封顶。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { Bell } from '@veltra/icons/normal'
import { UBadge, UButton } from '@veltra/mobile'
</script>
