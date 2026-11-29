<template>
  <div class="demo">
    <section>
      <h3>as · 角色预设（默认 content）</h3>
      <div class="stack">
        <UText as="main-title">main-title 主标题</UText>
        <UText as="title">title 标题</UText>
        <UText as="sub-title">sub-title 副标题</UText>
        <UText>content 正文（默认）</UText>
        <UText as="additional">additional 辅助说明</UText>
      </div>
    </section>

    <section>
      <h3>bold / italic / underline / deleted · 排版修饰</h3>
      <div class="stack">
        <UText bold>加粗</UText>
        <UText italic>斜体</UText>
        <UText underline>下划线</UText>
        <UText deleted>删除线</UText>
      </div>
      <p class="tip">deleted 与 underline 都写 text-decoration，同时开会互相覆盖。</p>
    </section>

    <section>
      <h3>fontSize / highlight · 覆盖字号与关键词高亮</h3>
      <div class="stack">
        <UText :font-size="20">fontSize=20，覆盖角色默认字号</UText>
        <UText highlight="移动端">支持移动端关键词高亮，跟随主题 warning 色。</UText>
        <UText :highlight="['低代码', '零改动']">同一份低代码 schema，双端零改动。</UText>
      </div>
      <p class="tip">highlight 只切分文本节点；插槽里的元素不会参与高亮。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UText } from '@veltra/mobile'
</script>
