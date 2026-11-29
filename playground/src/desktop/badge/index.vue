<template>
  <div class="demo">
    <section>
      <h3>value / type · 超过 max（默认 99）显示 99+</h3>
      <div class="row">
        <u-badge :value="5"><u-button>默认</u-button></u-badge>
        <u-badge :value="10" type="primary"><u-button>primary</u-button></u-badge>
        <u-badge :value="120"><u-button>120 → 99+</u-button></u-badge>
        <u-badge :value="120" :max="999"><u-button>max=999</u-button></u-badge>
      </div>
    </section>

    <section>
      <h3>dot / color / hidden</h3>
      <div class="row">
        <u-badge dot>未读消息</u-badge>
        <u-badge :value="8" color="green"><u-button>color 自定义</u-button></u-badge>
        <u-badge :value="1" hidden><u-button>hidden 不显示</u-button></u-badge>
      </div>
      <p class="tip">color 直接写 CSS 颜色，优先级高于 type；hidden 保留插槽只隐藏角标。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UBadge, UButton } from '@veltra/desktop'
</script>
