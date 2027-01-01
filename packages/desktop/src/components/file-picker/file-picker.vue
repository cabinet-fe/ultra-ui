<template>
  <FormControl>
    <component
      :is="tag"
      v-bind="$attrs"
      :class="cls.b"
      @click.stop="handleClickPicker"
      @dragover.prevent="handleDragover"
      @dragleave="handleDragLeave"
      @drop.prevent="handleDrop"
    >
      <input
        :multiple="multiple"
        :class="cls.e('native')"
        type="file"
        :disabled="disabled || readonly"
        :accept="accept"
        hidden
        placeholder="选择文件"
        ref="fileRef"
        @change="handleChange"
        capture="environment"
      />
      <slot :is-dragover="isDragover" />
    </component>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { useTemplateRef, ref } from 'vue'

import type { UploaderProps, UploaderEmits } from '../../types'
import { matchAccept } from './helper'

defineOptions({ name: 'UFilePicker', inheritAttrs: false })

const props = withDefaults(defineProps<UploaderProps>(), {
  tag: 'div',
  disabled: undefined,
  readonly: undefined
})

const emit = defineEmits<UploaderEmits>()

const { FormControl, disabled, readonly } = useFormControl(props)
const cls = bem('file-picker')

const fileRef = useTemplateRef<HTMLInputElement>('fileRef')
const isDragover = ref(false)

const processFiles = (files: File[]) => {
  if (disabled.value || readonly.value) return
  const filteredFiles = files.filter((file) => matchAccept(file, props.accept))
  emit('pick', filteredFiles)
}

const handleChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  const files = Array.from(target.files || [])
  processFiles(files)
  target.value = ''
}

const handleDragover = (e: DragEvent) => {
  if (disabled.value || readonly.value) return
  isDragover.value = true
}

const handleDragLeave = (e: DragEvent) => {
  if (disabled.value || readonly.value) return
  const currentTarget = e.currentTarget as HTMLElement
  const relatedTarget = e.relatedTarget as HTMLElement | null

  if (currentTarget.contains(relatedTarget)) return
  isDragover.value = false
}

const handleDrop = (e: DragEvent) => {
  isDragover.value = false
  const files = Array.from(e.dataTransfer?.files || [])
  processFiles(files)
}

function handleClickPicker() {
  if (disabled.value || readonly.value) return
  fileRef.value?.click()
}
</script>
