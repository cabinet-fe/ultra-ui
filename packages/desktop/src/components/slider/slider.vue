<template>
  <FormControl>
    <div v-if="!readonly" v-bind="$attrs" :class="className">
      <div
        :class="cls.e('track')"
        :style="{ '--u-slider-track-bg': trackBackground }"
        @pointerdown="onTrackDown"
      >
        <div
          v-if="slots.background && canStyleTrack"
          :class="cls.e('background')"
          aria-hidden="true"
          inert
        >
          <slot name="background" :value="values[0]" />
        </div>

        <div ref="rail" :class="cls.e('rail')">
          <div
            v-if="range || (continuous && ratios[0] > 0)"
            :class="cls.e('bar')"
            :style="barStyle"
          />

          <div
            v-for="(tick, idx) in ticks"
            :key="idx"
            :class="cls.e('tick')"
            :style="{ [axis]: `${tick}%` }"
          />

          <div
            v-for="idx in thumbIndices"
            :key="idx"
            ref="thumbs"
            :class="cls.e('thumb')"
            :style="{ [axis]: `${ratios[idx] * 100}%` }"
            role="slider"
            :tabindex="disabled ? -1 : 0"
            :aria-valuemin="min"
            :aria-valuemax="max"
            :aria-valuenow="values[idx]"
            :aria-valuetext="formatValueText(values[idx])"
            :aria-orientation="vertical ? 'vertical' : 'horizontal'"
            :aria-disabled="disabled || undefined"
            @pointerdown.stop="onThumbDown(idx, $event)"
            @keydown="onKeyDown(idx, $event)"
          />
        </div>
      </div>
    </div>

    <div v-else v-bind="$attrs">{{ model }}</div>
    <template #preview="{ value }">{{ value }}</template>
  </FormControl>
</template>

<script lang="ts" setup generic="T extends number | [number, number]">
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed, onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'

import type { SliderProps } from '../../types'
import { buildTicks, ratioToValue, snapValue, valueToRatio } from './use-slider'

defineOptions({ name: 'USlider', inheritAttrs: false })

const SINGLE_THUMBS = [0] as const
const RANGE_THUMBS = [0, 1] as const

const props = withDefaults(defineProps<SliderProps<T>>(), {
  min: 0,
  max: 100,
  disabled: undefined,
  readonly: undefined
})

const localModel = defineModel<T>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)
const slots = defineSlots<{ background?: (props: { value: number }) => any }>()

const cls = bem('slider')

const railRef = useTemplateRef('rail')
const thumbRefs = useTemplateRef<HTMLElement[]>('thumbs')

const draggingIndex = shallowRef<0 | 1 | null>(null)
const values = shallowRef<[number, number]>([props.min, props.min])

let dragRect: { start: number; size: number } | null = null

const thumbIndices = computed(() => (props.range ? RANGE_THUMBS : SINGLE_THUMBS))
const axis = computed(() => (props.vertical ? 'bottom' : 'left'))
const ticks = computed(() => buildTicks(props.min, props.max, props.step))
const continuous = computed(() => !props.range && ticks.value.length === 0)

const canStyleTrack = computed(() => !props.range && !disabled.value)
const trackBackground = computed(() =>
  canStyleTrack.value ? props.trackBackgrounds?.[values.value[0]] : undefined
)

const ratios = computed<[number, number]>(() => [
  valueToRatio(values.value[0], props.min, props.max),
  props.range ? valueToRatio(values.value[1], props.min, props.max) : 0
])

const className = computed(() => [
  cls.b,
  cls.m(size.value),
  bem.is('disabled', disabled.value),
  bem.is('dragging', draggingIndex.value !== null),
  bem.is('range', props.range),
  bem.is('continuous', continuous.value),
  bem.is(
    'min',
    canStyleTrack.value && ratios.value[0] === 0 && (continuous.value || !trackBackground.value)
  ),
  props.vertical ? 'is-vertical' : 'is-horizontal'
])

const barStyle = computed(() => {
  const [a, b] = ratios.value
  return {
    [axis.value]: `${Math.min(a, b) * 100}%`,
    [props.vertical ? 'height' : 'width']: `${Math.abs(b - a) * 100}%`
  }
})

const formatValueText = (value: number) =>
  props.valueText
    ? typeof props.valueText === 'function'
      ? props.valueText(value)
      : props.valueText
    : undefined

watch(
  [model, () => props.range, () => props.min, () => props.max],
  ([value, range, min]) => {
    if (draggingIndex.value !== null) return
    if (value === undefined) {
      values.value = [min, min]
      return
    }
    if (range) {
      const [a, b] = value as [number, number]
      values.value = a <= b ? [a, b] : [b, a]
    } else {
      values.value = [value as number, min]
    }
  },
  { immediate: true, deep: 1 }
)

function commit(index: 0 | 1, raw: number) {
  const next = snapValue(raw, props.min, props.max, props.step)
  const cur = values.value
  if (cur[index] === next) return

  const pair: [number, number] = index === 0 ? [next, cur[1]] : [cur[0], next]
  values.value = pair

  if (props.range) {
    const out: [number, number] = pair[0] <= pair[1] ? pair : [pair[1], pair[0]]
    const prev = model.value as [number, number] | undefined
    if (prev && Math.min(prev[0], prev[1]) === out[0] && Math.max(prev[0], prev[1]) === out[1]) {
      return
    }
    model.value = out as T
    return
  }

  if (next !== model.value) model.value = next as T
}

function updateFromPointer(index: 0 | 1, e: PointerEvent) {
  if (!dragRect || dragRect.size <= 0) return
  const raw = props.vertical
    ? (dragRect.start - e.clientY) / dragRect.size
    : (e.clientX - dragRect.start) / dragRect.size
  commit(index, ratioToValue(raw, props.min, props.max, props.step))
}

function onPointerMove(e: PointerEvent) {
  if (draggingIndex.value !== null) updateFromPointer(draggingIndex.value, e)
}

function stopDrag() {
  if (draggingIndex.value === null) return
  draggingIndex.value = null
  dragRect = null
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', stopDrag)
  window.removeEventListener('pointercancel', stopDrag)
}

function startDrag(index: 0 | 1, e: PointerEvent, jump: boolean) {
  if (disabled.value || e.button !== 0) return
  stopDrag()
  const rect = railRef.value?.getBoundingClientRect()
  if (!rect) return
  // 按下瞬间缓存轨道几何信息，避免 pointermove 每帧触发 reflow
  dragRect = props.vertical
    ? { start: rect.bottom, size: rect.height }
    : { start: rect.left, size: rect.width }
  draggingIndex.value = index
  if (jump) updateFromPointer(index, e)
  thumbRefs.value?.[index]?.focus({ preventScroll: true })
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', stopDrag)
  window.addEventListener('pointercancel', stopDrag)
}

const onTrackDown = (e: PointerEvent) => {
  if (!props.range) startDrag(0, e, true)
}

const onThumbDown = (index: 0 | 1, e: PointerEvent) => startDrag(index, e, false)

function onKeyDown(index: 0 | 1, e: KeyboardEvent) {
  if (disabled.value) return
  const step = props.step && props.step > 0 ? props.step : 1
  const page = Math.max(step, (props.max - props.min) / 10)
  const cur = values.value[index]
  let next: number | undefined

  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      next = cur + step
      break
    case 'ArrowLeft':
    case 'ArrowDown':
      next = cur - step
      break
    case 'PageUp':
      next = cur + page
      break
    case 'PageDown':
      next = cur - page
      break
    case 'Home':
      next = props.min
      break
    case 'End':
      next = props.max
      break
    default:
      return
  }

  e.preventDefault()
  commit(index, next)
}

onScopeDispose(stopDrag)
</script>
