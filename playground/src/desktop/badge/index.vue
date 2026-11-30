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
      <h3>dot / color / hidden · 独立使用（无插槽）</h3>
      <div class="row">
        <u-badge dot>未读消息</u-badge>
        <u-badge :value="8" color="#16a34a"><u-button>color 自定义</u-button></u-badge>
        <u-badge :value="1" hidden><u-button>hidden 不显示</u-button></u-badge>
        <u-badge :value="5" />
        <u-badge :value="99" type="primary" />
        <u-badge dot type="success" />
      </div>
      <p class="tip">不传默认插槽时进入行内独立模式，可直接嵌入表格、导航菜单或列表末尾。</p>
    </section>

    <section>
      <h3>position / overlap · 四角定位与圆形宿主</h3>
      <div class="row">
        <u-badge :value="3" position="top-left"><u-button>top-left</u-button></u-badge>
        <u-badge :value="3" position="bottom-right"><u-button>bottom-right</u-button></u-badge>
        <u-badge :value="3" position="bottom-left"><u-button>bottom-left</u-button></u-badge>
        <u-badge :value="6" overlap="circular">
          <u-button circle :icon="Bell" aria-label="通知" />
        </u-badge>
      </div>
      <p class="tip">圆形头像或圆形按钮传 overlap="circular" 可使角标收进圆弧边缘贴合。</p>
    </section>

    <section>
      <h3>inset / offset · 防裁剪（overflow: hidden 容器）</h3>
      <div
        class="row"
        style="
          overflow: hidden;
          border: 1px dashed var(--u-border-muted-color);
          border-radius: 6px;
          width: fit-content;
        "
      >
        <u-badge :value="8" inset>
          <u-button>inset 内嵌</u-button>
        </u-badge>
        <u-badge :value="12" :offset="[-6, 6]">
          <u-button>offset=[-6, 6]</u-button>
        </u-badge>
      </div>
      <p class="tip">在严格裁剪边缘的容器内，使用 inset 或负向 offset 可避免角标被裁断。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UBadge, UButton } from '@veltra/desktop'
import { Bell } from '@veltra/icons/normal'
</script>
