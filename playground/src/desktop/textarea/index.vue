<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 可拖拽调高，有内容悬停时出现清空按钮</h3>
      <u-textarea v-model="text" :rows="3" placeholder="写点什么吧…" />
      <p class="tip">值：{{ text.length }} 字。</p>
    </section>

    <section>
      <h3>maxlength + show-count · 计数「已输入/上限」，到顶变色</h3>
      <u-textarea v-model="text" :maxlength="60" show-count :rows="3" />
      <p class="tip">超出上限的输入被组件截断，不会写进 model。</p>
    </section>

    <section>
      <h3>autosize · 高度随内容增减，拖拽手柄自动隐藏</h3>
      <u-textarea v-model="text" autosize placeholder="内容多长，框就多高" />
    </section>

    <section>
      <h3>状态 · disabled / native-readonly / readonly</h3>
      <div class="stack" style="width: 360px">
        <u-textarea v-model="text" disabled :rows="2" />
        <u-textarea v-model="text" native-readonly :rows="2" />
        <u-textarea v-model="text" readonly />
      </div>
      <p class="tip">native-readonly 仍可选中复制；readonly 渲染为纯文本，用于表单只读回显。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UTextarea } from '@veltra/desktop'
import { shallowRef } from 'vue'

const text = shallowRef('界面清爽了很多，计数也更直观。')
</script>
