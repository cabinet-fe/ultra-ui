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
import { o } from '@cat-kit/core'
import { useFormFallbackProps } from '@veltra/compositions'
import { Close, Hide, View } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { injectFormContext } from '@veltra/utils'
import { computed, ref, shallowRef } from 'vue'

import type { PasswordInputProps } from '../../types'
import { UIcon } from '../icon'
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
  return o(props).pick(['disabled', 'placeholder', 'size', 'autocomplete'])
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

const showClear = computed(() => {
  return props.clearable && !disabled.value && !!model.value && hovered.value
})

const handleClear = (): void => {
  model.value = ''
}

const pwdVisible = shallowRef(false)

const toggleVisible = () => {
  pwdVisible.value = !pwdVisible.value
}
</script>
