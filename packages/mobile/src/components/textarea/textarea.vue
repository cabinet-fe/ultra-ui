<template>
  <FormControl>
    <div v-if="!readonly" v-bind="$attrs" :class="textareaClass" @click="textareaRef?.focus()">
      <textarea
        :class="cls.e('native')"
        :placeholder
        :value="model"
        :maxlength
        :rows
        :cols
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @change="handleChange"
        :disabled
        :readonly="nativeReadonly"
        ref="textareaRef"
      />
      <span v-if="props.maxlength && props.showCount" :class="cls.m('count')">
        {{ model?.length ?? 0 }}/{{ props.maxlength }}
      </span>
      <button
        v-if="props.clearable && model && !disabled"
        :class="cls.m('clear')"
        type="button"
        aria-label="清空"
        @click.stop="handleClear"
      >
        <Close />
      </button>
    </div>

    <span v-else v-bind="$attrs" :class="cls.m('readonly')">
      {{ model || FORM_EMPTY_CONTENT }}
    </span>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFocus, useFormControl } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { calcTextareaHeight } from '@veltra/ui-shared'
import { FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, useTemplateRef, watch } from 'vue'

import { bem } from '../../shared/bem'
import type { TextareaEmits, TextareaProps } from '../../types/textarea'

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

const textareaRef = useTemplateRef<HTMLTextAreaElement>('textareaRef')

const { focus, handleBlur, handleFocus } = useFocus((focused) => {
  focused ? emit('focus') : emit('blur')
})

const textareaClass = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('resize-none', !props.resize),
    bem.is('disabled', disabled.value),
    bem.is('readonly', readonly.value),
    bem.is('focus', focus.value),
    cls.m('more')
  ]
})

const handleInput = (e: Event) => {
  model.value = (e.target as HTMLTextAreaElement).value.slice(0, props.maxlength)
}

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
