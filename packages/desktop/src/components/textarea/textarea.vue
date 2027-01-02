<template>
  <FormControl>
    <div v-if="!readonly" v-bind="$attrs" :class="cls.e('wrapper')">
      <div :class="textareaClass" @mouseenter="hovered = true" @mouseleave="hovered = false">
        <textarea
          :class="cls.e('native')"
          :placeholder
          v-model="text"
          :maxlength
          :rows
          :cols
          @focus="handleFocus"
          @blur="handleBlur"
          @change="handleChange"
          :disabled
          :readonly="nativeReadonly"
          ref="textareaRef"
        />
        <button
          v-if="canClear"
          :class="[cls.e('clear'), bem.is('visible', showClear)]"
          type="button"
          tabindex="-1"
          aria-label="清空"
          @mousedown.prevent
          @click.stop="handleClear"
        >
          <u-icon><Close /></u-icon>
        </button>
      </div>
      <div
        v-if="maxlength && showCount"
        :class="[cls.e('count'), bem.is('limit', count >= maxlength)]"
      >
        {{ count }}/{{ maxlength }}
      </div>
    </div>

    <span v-else v-bind="$attrs" :class="cls.m('readonly')">{{ model || FORM_EMPTY_CONTENT }}</span>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFocus, useFormControl } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { calcTextareaHeight } from '@veltra/ui-shared'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

import type { TextareaProps, TextareaEmits } from '../../types'
import { UIcon } from '../icon'

defineOptions({ name: 'UTextarea', inheritAttrs: false })

const props = withDefaults(defineProps<TextareaProps>(), {
  placeholder: '请输入',
  resize: true,
  clearable: true,
  disabled: undefined,
  readonly: undefined,
  autosize: false
})

const cls = bem('textarea')

const emitEvent = defineEmits<TextareaEmits>()
const localModel = defineModel<string>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const textareaRef = useTemplateRef('textareaRef')

const text = computed({
  get: () => model.value,
  set: (value: string) => {
    model.value = value.slice(0, props.maxlength)
  }
})

const hovered = shallowRef(false)

const { focus, handleBlur, handleFocus } = useFocus((focused) => {
  focused ? emit('focus') : emit('blur')
})

const canClear = computed(() => props.clearable && !disabled.value && !props.nativeReadonly)

const count = computed(() => model.value?.length ?? 0)

/** 有内容且悬停或聚焦时才露出清空按钮 */
const showClear = computed(() => !!model.value && (hovered.value || focus.value))

const textareaClass = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    // 仅在清空按钮实际可见时预留右侧内边距，平常不浪费右侧空间
    bem.is('clear-visible', canClear.value && showClear.value),
    // autosize 下高度由内容决定，拖拽手柄无意义
    bem.is('resize-none', !props.resize || props.autosize),
    bem.is('disabled', disabled.value),
    bem.is('focus', focus.value),
    // form-item / table-editor 错误态描红挂在该修饰类上
    cls.m('more')
  ]
})

const handleClear = () => {
  model.value = ''
  emit('clear')
}

const handleChange = (e: Event) => {
  emit('change', (e.target as HTMLTextAreaElement).value)
}

watch(
  [model, textareaRef],
  ([model, textareaRef]) => {
    if (!textareaRef) return
    if (!props.autosize) return
    calcTextareaHeight(textareaRef)
  },
  { immediate: true }
)
</script>
