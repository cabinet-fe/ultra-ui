<template>
  <u-input
    :class="cls.b"
    :model-value="passwordText"
    v-bind="inputProps"
    :size="size"
    :readonly="readonly"
    :disabled="disabled"
    :clearable="false"
    @native:input="handleUpdatePwd"
    @update:model-value="!$event && handleClear()"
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
import { useFormFallbackProps } from '@veltra/compositions'
import { Close, Hide, View } from '@veltra/icons/normal'
import { usePasswordInput } from '@veltra/ui-shared/password-input/use-password-input.ts'
import { injectFormContext } from '@veltra/utils'

import { bem } from '../../shared/bem'
import type { PasswordInputProps } from '../../types/password-input'
import { UInput } from '../input'

defineOptions({ name: 'UPasswordInput' })

const props = withDefaults(defineProps<PasswordInputProps>(), {
  clearable: false,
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

const cls = bem('password-input')

const model = defineModel<string>()

const {
  inputProps,
  showClear,
  passwordText,
  pwdVisible,
  handleUpdatePwd,
  handleClear,
  toggleVisible
} = usePasswordInput({ props, model, disabled, clearEngaged: true })
</script>
