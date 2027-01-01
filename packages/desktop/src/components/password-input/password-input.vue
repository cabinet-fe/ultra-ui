<template>
  <FormControl>
    <u-input
      v-bind="$attrs"
      :class="cls.b"
      v-model="model"
      :placeholder
      :autocomplete
      :type="pwdVisible && !readonly ? 'text' : 'password'"
      :size
      :readonly
      :disabled
      :clearable="false"
      @change="emit('change', $event)"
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
    <template #preview="{ value }">{{ '●'.repeat(value.length) }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { Close, Hide, View } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, ref, shallowRef } from 'vue'

import type { PasswordInputEmits, PasswordInputProps } from '../../types'
import { UIcon } from '../icon'
import { UInput } from '../input'

defineOptions({ name: 'UPasswordInput', inheritAttrs: false })

const props = withDefaults(defineProps<PasswordInputProps>(), {
  clearable: false,
  autocomplete: 'current-password',
  disabled: undefined,
  readonly: undefined
})

const slots = defineSlots<{ prefix?: () => any }>()

const emitEvent = defineEmits<PasswordInputEmits>()
const localModel = defineModel<string>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('password-input')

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
