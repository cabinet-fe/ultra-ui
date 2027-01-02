<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      :class="className"
      trigger="click"
      width="auto"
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
            <u-icon :class="cls.e('icon')"><Time /></u-icon>
          </template>
        </u-input>
      </template>

      <template #content>
        <div :ref="scrollSelectedToCenter" :class="[cls.e('panel'), cls.em('panel', size)]">
          <div v-for="col in columns" :key="col.name" :class="cls.e('column')">
            <div :class="cls.e('spacer')" aria-hidden="true"></div>
            <div
              v-for="item in col.values"
              :key="item.value"
              :class="[
                cls.e('item'),
                bem.is('selected', col.selected === item.value),
                bem.is('disabled', item.disabled)
              ]"
              @click="handleSelect(col.name, item)"
            >
              {{ pad(item.value) }}
            </div>
            <div :class="cls.e('spacer')" aria-hidden="true"></div>
          </div>
        </div>
      </template>
    </u-dropdown>

    <template v-else>
      {{ displayedValue || FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      {{ parseDateValue(value, valueFormatStr)?.format(formatStr) || FORM_EMPTY_CONTENT }}
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { date, type Dater } from '@cat-kit/core'
import { useFormControl, useUserAction } from '@veltra/compositions'
import { Time } from '@veltra/icons/normal'
import {
  buildTimeValues,
  formatDateValue,
  parseDateValue,
  type TimeValueItem
} from '@veltra/ui-shared'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, nextTick, shallowRef, watch } from 'vue'

import type { TimePickerEmits, TimePickerProps } from '../../types'
import { UDropdown } from '../dropdown'
import { UIcon } from '../icon'
import { UInput } from '../input'

defineOptions({ name: 'UTimePicker', inheritAttrs: false })

const props = withDefaults(defineProps<TimePickerProps>(), {
  disabled: undefined,
  readonly: undefined,
  placeholder: '选择时间',
  clearable: true
})

const emitEvent = defineEmits<TimePickerEmits>()
const localModel = defineModel<TimePickerProps['modelValue']>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('time-picker')

const className = computed(() => [cls.b, cls.m(size.value)])

const formatStr = computed(() => props.format ?? 'HH:mm:ss')
const valueFormatStr = computed(() => props.valueFormat ?? formatStr.value)

const currentTime = shallowRef<Dater>()

const { userAction, isUserActive } = useUserAction()

watch(
  model,
  (modelValue) => {
    if (isUserActive()) return
    currentTime.value = parseDateValue(modelValue, valueFormatStr.value)
  },
  { immediate: true }
)

const displayedValue = computed(() => currentTime.value?.format(formatStr.value) ?? '')

type TimeUnit = 'hours' | 'minutes' | 'seconds'

const columns = computed(() => {
  const t = currentTime.value
  const disabledHours = new Set(props.disabledHours?.() ?? [])
  const disabledMinutes = new Set(props.disabledMinutes?.(t?.hours ?? 0) ?? [])
  const disabledSeconds = new Set(props.disabledSeconds?.(t?.hours ?? 0, t?.minutes ?? 0) ?? [])

  return [
    { name: 'hours' as const, selected: t?.hours, values: buildTimeValues(24, disabledHours) },
    {
      name: 'minutes' as const,
      selected: t?.minutes,
      values: buildTimeValues(60, disabledMinutes)
    },
    { name: 'seconds' as const, selected: t?.seconds, values: buildTimeValues(60, disabledSeconds) }
  ]
})

const pad = (value: number) => `${value}`.padStart(2, '0')

const commitSelectedTime = userAction((time: Dater) => {
  currentTime.value = time
  model.value = formatDateValue(time, { dataType: props.dataType, format: valueFormatStr.value })
  emit('change', time.raw)
})

function handleSelect(unit: TimeUnit, item: TimeValueItem) {
  if (item.disabled) return
  // 无初值时以当天 00:00:00 为基底，只改点击的维度，未选维度保持 0
  const next = (currentTime.value ?? date().setHours(0).setMinutes(0).setSeconds(0)).clone()
  if (unit === 'hours') next.setHours(item.value)
  else if (unit === 'minutes') next.setMinutes(item.value)
  else next.setSeconds(item.value)
  commitSelectedTime(next)
}

function handleClear() {
  currentTime.value = undefined
  model.value = undefined
  emit('change', undefined)
}

/** 函数 ref：面板经 Teleport 挂载时元素先创建、后插入文档（ref 回调时还未连接），推迟到 nextTick 再把各列滚动到选中值居中 */
function scrollSelectedToCenter(panel: Element | null) {
  if (!(panel instanceof HTMLElement)) return
  nextTick(() => {
    if (!panel.isConnected) return
    for (const column of panel.querySelectorAll<HTMLElement>(`.${cls.e('column')}`)) {
      const selected = column.querySelector('.is-selected')
      if (selected instanceof HTMLElement) {
        column.scrollTop = selected.offsetTop - (column.clientHeight - selected.offsetHeight) / 2
      }
    }
  })
}
</script>
