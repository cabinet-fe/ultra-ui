<template>
  <div class="demo">
    <section>
      <h3>header / content / action · 常规三件套，width 传数字自动加 px</h3>
      <div class="row" style="align-items: flex-start">
        <u-card :width="320">
          <u-card-header>标题</u-card-header>
          <u-card-content>正文内容</u-card-content>
          <u-card-action align-right>
            <u-button type="primary" text>取消</u-button>
            <u-button type="primary">确认</u-button>
          </u-card-action>
        </u-card>

        <u-card :width="320" integrate>
          <u-card-header>integrate</u-card-header>
          <u-card-content>去掉阴影，用于嵌在已有卡片/面板里</u-card-content>
        </u-card>
      </div>
      <p class="tip">
        u-card-* 子组件只能写在 u-card
        内，脱离会告警且丢样式。区块之间只有间距，不画分隔线、不分底色。
      </p>
    </section>

    <section>
      <h3>hoverBeam · 悬停沿外缘扫一圈后停在静态高亮描边，只描边不遮挡卡面</h3>
      <u-card :width="320" hover-beam>
        <u-card-header>悬停查看流光</u-card-header>
        <u-card-content>扫完不再循环，移出后淡出。</u-card-content>
      </u-card>
      <p class="tip">
        切换侧栏主题与毛玻璃开关验证贴合；--u-card-beam-* 可调色调、线宽与扫光时长。
      </p>
    </section>

    <section>
      <h3>cover · 封面图，搭配 content 时可自行控制内边距</h3>
      <u-card :width="320">
        <u-card-cover :src="cover" :height="120" />
        <u-card-content>
          <u-text as="title">卡片标题</u-text>
          <p class="tip">封面 + 内容 + 操作区是最常见的组合。</p>
        </u-card-content>
        <u-card-action align-right>
          <u-button type="primary" text :icon="Star">收藏</u-button>
          <u-button type="primary" :icon="MoreFilled" aria-label="更多" />
        </u-card-action>
      </u-card>
      <p class="tip">
        封面通栏：负 margin 抵消根节点内边距；--u-card-padding / --u-card-gap 可覆写。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import {
  UButton,
  UCard,
  UCardAction,
  UCardContent,
  UCardCover,
  UCardHeader,
  UText
} from '@veltra/desktop'
import { MoreFilled, Star } from '@veltra/icons/normal'

// 内联 SVG，避免演示页依赖外部图片
const cover = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120"><rect width="320" height="120" fill="#4d7ea8"/></svg>'
)}`
</script>
