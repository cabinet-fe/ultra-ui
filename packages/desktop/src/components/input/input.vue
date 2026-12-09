<template>
  <div
    v-if="!readonly"
    v-bind="$attrs"
    :class="inputClass"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <span v-if="$slots.prefix || prefix" :class="prefixClass" @click="handlePrefixClick">
      {{ prefix }}
      <slot name="prefix"></slot>
    </span>

    <input
      :class="cls.e('native')"
      :placeholder="props.placeholder"
      :type="type"
      :value="model"
      @input="handleInput"
      @change="handleChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @compositionstart="handleCompositionStart"
      @compositionend="handleCompositionEnd"
      :autocomplete="autocomplete"
      ref="el"
      :disabled="disabled"
      :readonly="nativeReadonly"
    />

    <span :class="suffixClass" v-if="hasSuffix">
      <UIcon v-if="showClear" :class="cls.e('clear')" title="清除" @click.stop="clearModelValue">
        <Close />
      </UIcon>

      <span v-else :class="cls.e('suffix-content')" @click="handleSuffixClick">
        {{ suffix }}
        <slot name="suffix"></slot>
      </span>
    </span>
  </div>

  <template v-else>
    {{ generateModel || FORM_EMPTY_CONTENT }}
  </template>
</template>

<script lang="tsx" setup>
import './style'
import { useFocus, useFormFallbackProps } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { injectFormContext } from '@veltra/utils'
import { computed, getCurrentInstance, ref, shallowRef, nextTick } from 'vue'

import type { InputEmits, InputProps, _InputExposed } from '../../types'
import { UIcon } from '../icon'

defineOptions({ name: 'UInput', inheritAttrs: false })

const props = withDefaults(defineProps<InputProps>(), {
  placeholder: '请输入',
  clearable: true,
  type: 'text',
  autocomplete: 'off',
  disabled: undefined,
  readonly: undefined
})

const emit = defineEmits<InputEmits>()

const model = defineModel<string>()

const inst = getCurrentInstance()

const cls = bem('input')

const { formProps } = injectFormContext()

const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props])

const { focus, handleBlur, handleFocus } = useFocus((focused) => {
  if (focused) {
    emit('focus')
  } else {
    emit('blur')
  }
})

const inputClass = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('disabled', disabled.value),
    bem.is('readonly', readonly.value),
    bem.is('focus', focus.value)
  ]
})

const prefixClass = [cls.e('prefix'), bem.is('clickable', !!inst?.vnode.props?.['onPrefix:click'])]

const suffixClass = [cls.e('suffix'), bem.is('clickable', !!inst?.vnode.props?.['onSuffix:click'])]

let isComposing = false

function handleCompositionStart() {
  isComposing = true
}

function handleCompositionEnd(e: Event) {
  isComposing = false
  handleInput(e)
}

const handleInput = (e: Event) => {
  if (isComposing) return

  const inputVal = (e.target as HTMLInputElement).value
  emit('native:input', e)

  const valid = props.pattern?.test(inputVal) ?? true

  if (!valid) return
  model.value = inputVal
}

const handlePrefixClick = () => {
  emit('prefix:click', model.value)
}

const handleSuffixClick = () => {
  emit('suffix:click', model.value)
}

const clearModelValue = () => {
  model.value = ''
  emit('clear')
}

const hovered = ref(false)
const handleMouseEnter = () => {
  hovered.value = true
}

const handleMouseLeave = () => {
  hovered.value = false
}

const showClear = computed(() => {
  return props.clearable && !disabled.value && !!model.value && hovered.value
})

const hasSuffixContent = computed(() => {
  return !!inst?.slots.suffix || !!props.suffix
})

const hasSuffix = computed(() => {
  return hasSuffixContent.value || showClear.value
})

const handleChange = (e: Event) => {
  const target = e.target as HTMLInputElement

  const valid = props.pattern?.test(target.value) ?? true

  if (valid) {
    emit('change', target.value)
  } else {
    nextTick(() => {
      target.value = model.value ?? ''
    })
  }
}

const el = shallowRef<HTMLInputElement>()

const generateModel = computed(() => {
  if (!model.value) return ''

  // 只读态没有显隐切换可点，密码始终遮蔽输出
  const text = props.type === 'password' ? '●'.repeat(model.value.length) : model.value
  return `${props.prefix ?? ''}${text}${props.suffix ?? ''}`
})

defineExpose<_InputExposed>({ el })
</script>
