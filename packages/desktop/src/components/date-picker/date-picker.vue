<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      :class="className"
      trigger="click"
      width="auto"
      ref="dropdownRef"
      :disabled
    >
      <template #trigger>
        <u-input
          :size
          :readonly
          native-readonly
          :clearable
          :placeholder
          :model-value="displayedValue"
          :disabled
          @clear="handleClear"
        >
          <template #suffix>
            <u-icon :class="cls.e('icon')"><Calendar /></u-icon>
          </template>
        </u-input>
      </template>

      <template #content>
        <UDatePanel
          :size
          :type
          :disabled-date
          :date="currentDate"
          @select:date="handleSelectDate"
        />
      </template>
    </u-dropdown>

    <template v-else>
      {{ displayedValue || FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      {{ parseModelValue(value)?.format(formatStr) || FORM_EMPTY_CONTENT }}
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { date, Dater } from '@cat-kit/core'
import { useFormControl, useUserAction } from '@veltra/compositions'
import { Calendar } from '@veltra/icons/normal'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

import type { DatePickerEmits, DatePickerProps } from '../../types'
import type { DropdownExposed } from '../../types'
import { UDatePanel } from '../date-panel'
import { UDropdown } from '../dropdown'
import { UIcon } from '../icon'
import { UInput } from '../input'

defineOptions({ name: 'UDatePicker', inheritAttrs: false })

const props = withDefaults(defineProps<DatePickerProps>(), {
  placeholder: '选择日期',
  type: 'date',
  dataType: 'string',
  disabled: undefined,
  readonly: undefined,
  clearable: true
})

const emitEvent = defineEmits<DatePickerEmits>()
const localModel = defineModel<DatePickerProps['modelValue']>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('date-picker')

const className = computed(() => {
  return [cls.b, cls.m(size.value)]
})

const dropdownRef = useTemplateRef<DropdownExposed>('dropdownRef')

const formatStr = computed(() => {
  const { format, type } = props
  if (format) return format
  if (type === 'date') return 'yyyy-MM-dd'
  if (type === 'month') return 'yyyy-MM'
  if (type === 'year') return 'yyyy'
  return 'yyyy-MM-dd'
})

const currentDate = shallowRef<Dater>()

const { userAction, isUserActive } = useUserAction()

function parseModelValue(val?: string | number | Date): Dater | undefined {
  if (val == null || val === '') return undefined
  if (val instanceof Date || typeof val === 'number') {
    const d = date(val)
    return isNaN(d.timestamp) ? undefined : d
  }
  if (typeof val === 'string') {
    if (props.dataType === 'string' && props.valueFormat) {
      const parsed = Dater.parse(val, props.valueFormat)
      if (!isNaN(parsed.timestamp)) return parsed
    }
    const fallback = date(val)
    return isNaN(fallback.timestamp) ? undefined : fallback
  }
  return undefined
}

watch(
  model,
  (modelValue) => {
    if (isUserActive()) return
    currentDate.value = parseModelValue(modelValue)
  },
  { immediate: true }
)

const displayedValue = computed(() => {
  return currentDate.value?.format(formatStr.value) ?? ''
})

function formatModelValue(d: Dater) {
  if (props.dataType === 'date') {
    return d.raw
  }
  if (props.dataType === 'timestamp') {
    return d.timestamp
  }
  return d.format(props.valueFormat ?? formatStr.value)
}

const commitSelectedDate = userAction((date: Dater) => {
  currentDate.value = date
  model.value = formatModelValue(date)
  emit('change', date.raw)
})

async function handleSelectDate(date: Dater) {
  await commitSelectedDate(date)
  dropdownRef.value?.close()
}

function handleClear() {
  currentDate.value = undefined
  model.value = undefined
  emit('change', undefined)
}
</script>
