<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 点击选择，pick 回传 File[]</h3>
      <div class="row">
        <u-file-picker @pick="picked = $event">
          <u-button>选择文件</u-button>
        </u-file-picker>
        <span class="hint">已选：{{ picked.map((f) => f.name).join('、') || '无' }}</span>
      </div>
    </section>

    <section>
      <h3>accept + multiple · 限制类型与多选</h3>
      <div class="row">
        <u-file-picker accept="image/*" multiple @pick="images = $event">
          <u-button type="primary">选择图片（可多选）</u-button>
        </u-file-picker>
        <span class="hint"
          >{{ images.length }} 张：{{ images.map((f) => f.name).join('、') || '无' }}</span
        >
      </div>
      <p class="tip">accept 在 pick 前按扩展名 / MIME 过滤，不匹配的文件被静默丢弃。</p>
    </section>

    <section>
      <h3>拖拽上传 · 插槽作用域暴露 isDragover</h3>
      <u-file-picker v-slot="{ isDragover }" style="display: block" @pick="picked = $event">
        <div :style="dropzone(isDragover)">
          {{ isDragover ? '释放以上传' : '拖文件到此处，或点击选择' }}
        </div>
      </u-file-picker>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UFilePicker } from '@veltra/desktop'
import { shallowRef } from 'vue'

const picked = shallowRef<File[]>([])
const images = shallowRef<File[]>([])

const dropzone = (active: boolean) =>
  `padding: 32px; text-align: center; border: 1px dashed ${active ? 'var(--u-color-primary)' : 'var(--u-border-color)'}; border-radius: var(--u-radius-default); background: ${active ? 'var(--u-bg-color-hover)' : 'transparent'}; cursor: pointer;`
</script>
