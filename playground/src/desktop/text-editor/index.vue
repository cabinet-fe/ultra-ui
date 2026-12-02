<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 收 / 发 HTML，工具栏走内置默认项</h3>
      <u-rich-text-editor v-model="content" placeholder="输入内容，支持标题、列表、链接…" />
      <p class="tip">未配置 image 时工具栏没有图片按钮，粘贴图片也不生效；输出为 HTML 字符串。</p>
    </section>

    <section>
      <h3>链接 · 弹层输入地址与显示文字，可改 target，再点一次可编辑或移除</h3>
      <u-rich-text-editor v-model="linkContent" placeholder="选中文字后点链接按钮" />
    </section>

    <section>
      <h3>图片上传 · image.upload 返回服务器地址，插入瞬间本地预览 + loading</h3>
      <u-rich-text-editor v-model="uploadContent" :image="{ upload: fakeUpload }" />
      <p class="tip">
        upload 抛错时占位图移除并回调 onError；不配 upload / base64 就不会出现图片按钮。
      </p>
    </section>

    <section>
      <h3>base64 · 小图直接内联，无需服务端</h3>
      <u-rich-text-editor v-model="base64Content" :image="{ base64: true, maxSize: 200 * 1024 }" />
    </section>

    <section>
      <h3>readonly · 只读展示（工具栏隐藏，链接点击新窗口打开）</h3>
      <u-rich-text-editor :model-value="linkContent" readonly />
      <div class="row" style="margin-top: 8px">
        <u-button size="small" @click="linkContent = '<p>你好，<strong>Veltra</strong></p>'">
          设置初始值
        </u-button>
        <u-button size="small" @click="linkContent = ''">清空</u-button>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

const content = shallowRef('<p>这是一段 <em>富文本</em> 内容。</p>')
const linkContent = shallowRef('')
const uploadContent = shallowRef('')
const base64Content = shallowRef('')

/** 演示用假上传：延迟 600ms 后用在线占位图充当服务器地址 */
function fakeUpload(file: File): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(
      () => resolve(`https://picsum.photos/seed/${encodeURIComponent(file.name)}/480/270`),
      600
    )
  })
}
</script>
