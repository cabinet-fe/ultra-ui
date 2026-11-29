<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 传入 text 即铺满容器的重复文字底纹</h3>
      <div
        style="
          position: relative;
          height: 140px;
          border: 1px solid var(--u-border-muted-color);
          border-radius: 8px;
        "
      >
        <u-watermark text="Ultra UI 内部资料" style="position: absolute; height: 100%" />
      </div>
      <p class="tip">
        组件默认 fixed 铺满视口（pointer-events 穿透），演示里用内联 style 收敛到定位容器内。
      </p>
    </section>

    <section>
      <h3>route / fontSize · 旋转角度与字号</h3>
      <div
        style="
          position: relative;
          height: 140px;
          border: 1px solid var(--u-border-muted-color);
          border-radius: 8px;
        "
      >
        <u-watermark
          text="CONFIDENTIAL"
          :route="0"
          :font-size="18"
          style="position: absolute; height: 100%"
        />
      </div>
      <p class="tip">
        route 为旋转角度（默认 -30 度），fontSize 默认 60；append-to-body 时挂到 body
        并忽略默认插槽。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UWatermark } from '@veltra/desktop'
</script>
