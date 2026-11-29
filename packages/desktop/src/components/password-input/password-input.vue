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
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <template #suffix>
      <span :class="cls.e('suffix')">
        <UIcon v-if="showClear" :class="cls.e('clear')" title="清除" @click.stop="handleClear">
          <Close />
        </UIcon>
        <UIcon :class="cls.e('visibility-toggle')" :size="18" @click.stop="toggleVisible">
          <Hide v-if="pwdVisible" />
          <View v-else />
        </UIcon>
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
import { bem, injectFormContext } from '@veltra/utils'
import { ref } from 'vue'

import type { PasswordInputProps } from '../../types'
import { UIcon } from '../icon'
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

const hovered = ref(false)

const handleMouseEnter = (): void => {
  hovered.value = true
}

const handleMouseLeave = (): void => {
  hovered.value = false
}

const {
  inputProps,
  showClear,
  passwordText,
  pwdVisible,
  handleUpdatePwd,
  handleClear,
  toggleVisible
} = usePasswordInput({ props, model, disabled, clearEngaged: hovered })
</script>
