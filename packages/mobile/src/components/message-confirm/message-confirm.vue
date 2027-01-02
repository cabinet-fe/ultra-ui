<template>
  <div :class="[cls.b, cls.m(size)]" :style="{ zIndex: layer }">
    <div :class="cls.e('mask')"></div>
    <div :class="cls.e('box')" role="alertdialog" aria-modal="true">
      <div :class="cls.e('header')" v-if="title">{{ title }}</div>
      <div :class="cls.e('content')">{{ message }}</div>
      <div :class="cls.e('footer')">
        <UButton
          text
          :class="[cls.em('footer', 'btn'), cls.em('footer', 'cancel')]"
          v-if="cancelButtonText"
          @click="emit('close', 'cancel')"
          >{{ cancelButtonText }}</UButton
        >
        <UButton
          text
          :type="confirmButtonType"
          :class="cls.em('footer', 'btn')"
          @click="emit('close', 'confirm')"
          >{{ confirmButtonText }}</UButton
        >
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { zIndex, type ColorType, type ComponentSize } from '@veltra/utils'

import { bem } from '../../shared/bem'
import type { MessageConfirmEmits, MessageConfirmProps } from '../../types/message-confirm'
import { UButton } from '../button'

defineOptions({ name: 'UMessageConfirm' })

const props = withDefaults(defineProps<MessageConfirmProps>(), {
  title: '',
  message: '',
  confirmButtonText: '确定',
  confirmButtonType: 'primary' as ColorType,
  cancelButtonText: ''
})

const emit = defineEmits<MessageConfirmEmits>()

const cls = bem('message-confirm')

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

// 函数式调用由 API 层分配层级；组件直用时自增兜底
const layer = props.zIndex ?? zIndex()
</script>
