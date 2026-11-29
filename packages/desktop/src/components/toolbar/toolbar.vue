<template>
  <div
    ref="toolbar"
    role="toolbar"
    :aria-orientation="direction"
    :class="[
      cls.b,
      cls.m(size),
      cls.m(direction),
      bem.is('shadow', shadow),
      bem.is('magnify', magnify && isHorizontal)
    ]"
    @pointermove="onPointerMove"
    @pointerleave="onLeave"
    @pointercancel="onLeave"
  >
    <template v-for="(entry, idx) of items" :key="entry === '|' ? `d-${idx}` : entry.key">
      <span
        v-if="entry === '|'"
        :class="cls.e('divider')"
        role="separator"
        :aria-orientation="isHorizontal ? 'vertical' : 'horizontal'"
      />
      <button
        v-else
        type="button"
        :class="[
          cls.e('item'),
          bem.is('disabled', entry.disabled),
          bem.is('labeled', isHorizontal && Boolean(entry.label))
        ]"
        :disabled="entry.disabled"
        :aria-label="!(isHorizontal && entry.label) ? (entry.tip ?? entry.label) : undefined"
        @click="onItemClick(entry, $event)"
        @mouseenter="showTip($event, entry)"
        @mouseleave="hideTip"
      >
        <slot name="item" :item="entry" :index="idx">
          <component v-if="entry.icon" :is="entry.icon" />
          {{ isHorizontal ? entry.label : '' }}
        </slot>
      </button>
    </template>

    <u-tip
      v-if="tipEl"
      :visible="tipVisible"
      :trigger-dom="tipEl"
      :content="tipText"
      :direction="isHorizontal ? 'top' : 'right'"
      disabled
      @update:visible="tipVisible = $event"
    />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed, onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'

import type { ComponentSize, ToolbarActionItem, ToolbarEmits, ToolbarProps } from '../../types'
import { UTip } from '../tip'

defineOptions({ name: 'UToolbar' })

const {
  items = [],
  direction = 'horizontal',
  shadow = true,
  magnify = false,
  size: propSize
} = defineProps<ToolbarProps>()

const emit = defineEmits<ToolbarEmits>()

defineSlots<{ item?: (props: { item: ToolbarActionItem; index: number }) => any }>()

const { size } = useFallbackProps(
  [
    {
      get size() {
        return propSize
      }
    }
  ],
  { size: 'default' as ComponentSize }
)

const cls = bem('toolbar')
const toolbarRef = useTemplateRef<HTMLDivElement>('toolbar')
const isHorizontal = computed(() => direction === 'horizontal')

const tipEl = shallowRef<HTMLElement>()
const tipText = shallowRef('')
const tipVisible = shallowRef(false)

function showTip(e: MouseEvent, item: ToolbarActionItem) {
  const text = item.tip ?? (!isHorizontal.value ? item.label : undefined)
  if (!text || item.disabled) {
    hideTip()
    return
  }
  tipEl.value = e.currentTarget as HTMLElement
  tipText.value = text
  tipVisible.value = true
}

function hideTip() {
  tipVisible.value = false
}

function onItemClick(item: ToolbarActionItem, e: MouseEvent) {
  if (item.disabled) return
  emit('click', item, e)
}

const MAGNIFY_RADIUS = 120
const MAGNIFY_SCALE = 1.4
const MAGNIFYING_CLS = bem.is('magnifying')
const SCALE_VAR = '--u-toolbar-scale'

let rafId: number | null = null
let pointerX = 0

function resetMagnify() {
  if (rafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  const bar = toolbarRef.value
  if (!bar) return
  bar.classList.remove(MAGNIFYING_CLS)
  for (const child of bar.children) {
    if (child.tagName === 'BUTTON') (child as HTMLElement).style.removeProperty(SCALE_VAR)
  }
}

function applyScale() {
  rafId = null
  const bar = toolbarRef.value
  if (!bar || !magnify || !isHorizontal.value) return

  for (const child of bar.children) {
    if (child.tagName !== 'BUTTON') continue
    const el = child as HTMLButtonElement
    if (el.disabled) {
      el.style.setProperty(SCALE_VAR, '1')
      continue
    }
    const rect = el.getBoundingClientRect()
    const dist = Math.abs(pointerX - (rect.left + rect.width / 2))
    const ratio =
      dist >= MAGNIFY_RADIUS ? 0 : 0.5 * (1 + Math.cos((Math.PI * dist) / MAGNIFY_RADIUS))
    el.style.setProperty(SCALE_VAR, (1 + (MAGNIFY_SCALE - 1) * ratio).toFixed(4))
  }
}

function onPointerMove(e: PointerEvent) {
  if (
    !magnify ||
    !isHorizontal.value ||
    (typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  ) {
    return
  }
  pointerX = e.clientX
  toolbarRef.value?.classList.add(MAGNIFYING_CLS)
  if (rafId === null && typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(applyScale)
  }
}

function onLeave() {
  hideTip()
  resetMagnify()
}

watch(
  () => magnify && isHorizontal.value,
  (active) => {
    if (!active) resetMagnify()
  }
)

onScopeDispose(resetMagnify)
</script>
