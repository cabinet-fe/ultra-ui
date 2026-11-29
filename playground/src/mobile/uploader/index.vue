<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定 UploaderFileItem[]，不传 upload 走本地 blob 预览</h3>
      <UUploader v-model="basicFiles" multiple />
      <p class="tip">
        已选 {{ basicFiles.length }} 个；图片点开内置大图预览，文档只派发 click-file。
      </p>
    </section>

    <section>
      <h3>max-count / max-size / before-read · 数量、体积、类型三重限制</h3>
      <UUploader
        v-model="limitedFiles"
        multiple
        accept=".pdf,image/*"
        :max-count="3"
        :max-size="200 * 1024"
        :before-read="isPdfOrImage"
        @oversize="oversized++"
      />
      <p class="tip">
        超 3 个后隐藏上传入口；超 200KB 触发 oversize 并丢弃（{{ oversized }} 次）。
      </p>
    </section>

    <section>
      <h3>upload · 自定义上传函数，返回最终地址；上传中显示遮罩</h3>
      <UUploader v-model="uploadedFiles" multiple :upload="fakeUpload" />
    </section>

    <section>
      <h3>disabled / readonly · 只回显、不可增删</h3>
      <UUploader :model-value="files" disabled />
      <UUploader :model-value="files" readonly />
      <p class="tip">disabled 完全不可交互（置灰）；readonly 仍可点开图片预览，只是不能增删。</p>
    </section>

    <section>
      <h3>表单行内 · 放在 UForm 里，field + label 即成为表单字段</h3>
      <UForm :model="form">
        <UUploader v-model="form.attachments" field="attachments" label="报销附件" multiple />
      </UForm>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { UploaderFileItem } from '@veltra/mobile'
import { UForm, UUploader } from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const basicFiles = shallowRef<UploaderFileItem[]>([])
const limitedFiles = shallowRef<UploaderFileItem[]>([])
const uploadedFiles = shallowRef<UploaderFileItem[]>([])
const oversized = shallowRef(0)

const files: UploaderFileItem[] = [
  { url: '', name: '报销单据.pdf', size: 1024 * 512 },
  { url: '', name: '费用明细.xlsx', size: 1024 * 64 }
]

const isPdfOrImage = (file: File) =>
  /\.(pdf|png|jpe?g)$/i.test(file.name) || file.type.startsWith('image/')

/** 模拟接口：延时后返回地址 */
const fakeUpload = (file: File) =>
  new Promise<string>((resolve) => setTimeout(() => resolve(URL.createObjectURL(file)), 1200))

const form = reactive({ attachments: [] as UploaderFileItem[] })
</script>
