<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 收 / 发 HTML，工具栏走内置默认项</h3>
      <u-rich-text-editor v-model="content" placeholder="输入内容，支持标题、列表、图片…" />
      <p class="tip">输出为 HTML 字符串；format="json" 时改存 Lexical 序列化 JSON。</p>
    </section>

    <section>
      <h3>v-model 回写 · 外部赋值会重置编辑器内容</h3>
      <u-rich-text-editor v-model="content" />
      <div class="row" style="margin-top: 8px">
        <u-button size="small" @click="content = '<p>你好，<strong>Veltra</strong></p>'">
          设置初始值
        </u-button>
        <u-button size="small" @click="content = ''">清空</u-button>
      </div>
    </section>

    <section>
      <h3>readonly · 只读展示（工具栏隐藏，可选中复制）</h3>
      <u-rich-text-editor :model-value="content" readonly />
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

const content = shallowRef('<p>这是一段 <em>富文本</em> 内容。</p>')
</script>
