<template>
  <FormControl>
    <ul v-bind="$attrs" :class="[cls.b, cls.m(size)]">
      <li
        v-for="(_, index) in length"
        :key="index"
        :tabindex="disabled || readonly ? -1 : 0"
        @keydown="onKeydown($event, valueArray[index]!, index)"
        @focus="focus(index)"
        @blur="index === position && (blur = true)"
        ref="items"
        :class="[cls.e('item'), bem.is('focus', index === position && !blur)]"
      >
        <span :class="cls.em('item', 'text')" v-if="index < valueArray.length">
          {{ valueArray[index] }}
        </span>

        <span :class="cls.em('item', 'cursor')" v-else-if="index === position"></span>
      </li>
    </ul>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed, ref, useTemplateRef, watch } from 'vue'

import type { GridInputProps, GridInputEmits, GridInputExposed } from '../../types'

defineOptions({ name: 'UGridInput', inheritAttrs: false })

const emit = defineEmits<GridInputEmits>()

const props = withDefaults(defineProps<GridInputProps>(), {
  length: 6,
  zero: false,
  separator: '-',
  disabled: undefined,
  readonly: undefined
})

const localModel = defineModel<string>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const cls = bem('grid-input')

const numberReg = computed(() => (props.zero ? /^[0-9]$/ : /^[1-9]$/))

const valueArray = ref<string[]>([])

const position = ref<number>(-1)

const blur = ref<boolean>(false)

const items = useTemplateRef<HTMLElement[]>('items')

const joinValue = (cells: string[]) => cells.join(props.separator)

const parseValue = (value?: string): string[] => {
  if (!value) return []
  const sep = props.separator
  const parts = sep === '' ? Array.from(value) : value.split(sep)
  return parts.filter((part) => part !== '').slice(0, props.length)
}

watch(
  () => [model.value, props.separator, props.length] as const,
  () => {
    const next = parseValue(model.value)
    if (joinValue(next) === joinValue(valueArray.value)) return
    valueArray.value = next
  },
  { immediate: true }
)

const emitValue = () => {
  const value = joinValue(valueArray.value)
  emit('input', value)
  model.value = value
}

const focus = (index?: number) => {
  if (disabled.value || readonly.value) return
  if (index === undefined) {
    focus(position.value)
    return
  }
  if (index !== 0 && index > valueArray.value.length) {
    index = valueArray.value.length
  }
  position.value = index
  items.value?.[index]?.focus()
  blur.value = false
}

const changeValue = (value: string, index: number) => {
  if (position.value === props.length) return

  if (index < valueArray.value.length) {
    valueArray.value.splice(index, 1, value)
  } else if (index === valueArray.value.length) {
    valueArray.value.push(value)
  } else {
    return
  }
  position.value++
  focus()

  emitValue()
}

const baseOperation: Record<string, (value: string, index: number) => void> = {
  Backspace: (_value: string, index: number) => {
    if (index < valueArray.value.length) {
      valueArray.value.splice(index, 1)
    } else if (index - 1 >= 0) {
      valueArray.value.splice(index - 1, 1)
    }
    if (index !== 0) {
      focus(index - 1)
    }
    emitValue()
  },
  ArrowLeft: (_value: string, index: number) => {
    if (index === 0) return
    focus(index - 1)
  },
  ArrowRight: (_value: string, index: number) => {
    if (index === valueArray.value.length) return
    focus(index + 1)
  }
}

const onKeydown = (e: KeyboardEvent, value: string, index: number) => {
  if (disabled.value || readonly.value) return
  if (numberReg.value.test(e.key)) {
    changeValue(e.key, index)
    return
  }
  baseOperation[e.key]?.(value, index)
}

const clear = () => {
  valueArray.value = []
  position.value = -1
}

defineExpose<GridInputExposed>({ clear })
</script>
