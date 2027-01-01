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

    <template #preview="{ value }">{{ '●'.repeat(value.length) }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { Close, Hide, View } from '@veltra/icons/normal'
import { computed, shallowRef } from 'vue'

import { bem } from '../../shared/bem'
import type { PasswordInputEmits, PasswordInputProps } from '../../types/password-input'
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
