<template>
  <div class="demo">
    <section>
      <h3>基础用法 · value 叠加在内容右上角</h3>
      <div class="row">
        <UBadge :value="5">
          <UButton size="small">消息</UButton>
        </UBadge>
        <UBadge dot overlap="circular">
          <UButton size="small" circle :icon="Bell" aria-label="通知" />
        </UBadge>
        <UBadge :value="6" overlap="circular">
          <UButton size="small" circle :icon="Bell" aria-label="未读" />
        </UBadge>
      </div>
      <p class="tip">
        dot 为纯圆点并忽略 value；圆形头像或按钮使用 overlap="circular" 可让角标贴合圆弧。
      </p>
    </section>

    <section>
      <h3>type / color / 独立使用（无插槽）</h3>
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
        <UBadge :value="5" />
        <UBadge :value="99" type="primary" />
        <UBadge dot type="success" />
      </div>
    </section>

    <section>
      <h3>position / inset / offset · 角落定位与防裁剪</h3>
      <div
        class="row"
        style="
          overflow: hidden;
          border: 1px dashed var(--u-border-muted-color);
          border-radius: 6px;
          width: fit-content;
        "
      >
        <UBadge :value="3" position="top-left" inset>
          <UButton size="small">top-left + inset</UButton>
        </UBadge>
        <UBadge :value="12" position="bottom-right" :offset="[-6, -6]">
          <UButton size="small">bottom-right + offset</UButton>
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
