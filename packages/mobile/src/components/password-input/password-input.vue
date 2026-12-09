<template>
  <u-input
    :class="cls.b"
    v-model="model"
    v-bind="inputProps"
    :type="pwdVisible && !readonly ? 'text' : 'password'"
    :size="size"
    :readonly="readonly"
    :disabled="disabled"
    :clearable="false"
  >
    <template #suffix>
      <span :class="cls.e('suffix')">
        <button
          v-if="showClear"
          :class="cls.e('clear')"
          type="button"
          aria-label="清除"
          @click.stop="handleClear"
        >
          <Close />
        </button>
        <button
          :class="cls.e('visibility-toggle')"
          type="button"
          :aria-label="pwdVisible ? '隐藏密码' : '显示密码'"
          @click.stop="toggleVisible"
        >
          <Hide v-if="pwdVisible" />
          <View v-else />
        </button>
      </span>
    </template>

    <template #prefix v-if="slots.prefix">
      <slot name="prefix" />
    </template>
  </u-input>
</template>

<script lang="ts" setup>
import './style'
import { o } from '@cat-kit/core'
import { useFormFallbackProps } from '@veltra/compositions'
import { Close, Hide, View } from '@veltra/icons/normal'
import { injectFormContext } from '@veltra/utils'
import { computed, shallowRef } from 'vue'

import { bem } from '../../shared/bem'
import type { PasswordInputProps } from '../../types/password-input'
import { UInput } from '../input'

defineOptions({ name: 'UPasswordInput' })

const props = withDefaults(defineProps<PasswordInputProps>(), {
  clearable: false,
  autocomplete: 'current-password',
  disabled: undefined,
  readonly: undefined
})

const slots = defineSlots<{ prefix?: () => any }>()

const { formProps } = injectFormContext()

const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props], {
  size: 'default',
  disabled: false,
  readonly: false
})

const inputProps = computed(() => {
  return o(props as Record<string, any>).pick(['disabled', 'placeholder', 'size', 'autocomplete'])
})

const cls = bem('password-input')

const model = defineModel<string>()

// 移动端无 hover，有值即展示清除按钮
const showClear = computed(() => {
  return props.clearable && !disabled.value && !!model.value
})

const handleClear = (): void => {
  model.value = ''
}

const pwdVisible = shallowRef(false)

const toggleVisible = () => {
  pwdVisible.value = !pwdVisible.value
}
</script>
