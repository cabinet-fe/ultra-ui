<template>
  <UDropdown
    ref="dropdownRef"
    v-model:visible="visible"
    :class="cls.b"
    trigger="click"
    :direction
    :alignment
    :disabled
    width="auto"
    min-width="140px"
    :content-class="cls.e('panel')"
    @keydown="handlePanelKeyDown"
  >
    <template #trigger>
      <slot name="trigger">
        <button
          ref="triggerBtnRef"
          type="button"
          :class="[cls.e('trigger'), bem.is('disabled', disabled)]"
          :disabled
          title="更多选项"
          aria-label="更多选项"
          aria-haspopup="menu"
          :aria-expanded="visible"
          :aria-controls="menuId"
          @keydown="handleTriggerKeyDown"
        >
          <UIcon>
            <Plus />
          </UIcon>
        </button>
      </slot>
    </template>

    <template #content>
      <div
        ref="menuRef"
        :id="menuId"
        :class="cls.e('list')"
        role="menu"
        tabindex="-1"
        aria-label="上下文选项"
      >
        <slot name="prepend" :close="close" />

        <div v-if="upload" ref="filePickerWrapRef">
          <UFilePicker :multiple :accept :disabled @pick="handlePick">
            <div
              role="menuitem"
              tabindex="-1"
              :aria-disabled="disabled || undefined"
              :class="[
                cls.e('option'),
                bem.is('highlighted', activeIndex === 0),
                bem.is('disabled', disabled)
              ]"
              @mouseenter="handleHover(0, disabled)"
            >
              <UIcon :class="cls.e('option-icon')">
                <Attach />
              </UIcon>
              <span>{{ resolvedUploadLabel }}</span>
            </div>
          </UFilePicker>
        </div>

        <div
          v-for="(item, idx) in items"
          :key="item.key"
          role="menuitem"
          tabindex="-1"
          :aria-disabled="item.disabled || undefined"
          :class="[
            cls.e('option'),
            bem.is('highlighted', activeIndex === itemMenuIndex(idx)),
            bem.is('disabled', !!item.disabled)
          ]"
          @mouseenter="handleHover(itemMenuIndex(idx), !!item.disabled)"
          @click="handleSelectItem(item)"
        >
          <UIcon v-if="item.icon" :class="cls.e('option-icon')">
            <component :is="item.icon" />
          </UIcon>
          <div :class="cls.e('option-body')">
            <span :class="cls.e('option-label')">{{ item.label }}</span>
            <span v-if="item.description" :class="cls.e('option-desc')">
              {{ item.description }}
            </span>
          </div>
        </div>

        <slot :close="close" />
      </div>
    </template>
  </UDropdown>
</template>

<script lang="ts" setup>
import './style'
import { type DropdownExposed, UDropdown, UFilePicker, UIcon } from '@veltra/desktop'
import { Attach, Plus } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'

import type {
  _AiContextPickerExposed,
  AiContextPickerEmits,
  AiContextPickerItem,
  AiContextPickerProps
} from '../../types'
import { useAiLocale } from '../_shared/di'

defineOptions({ name: 'UAiContextPicker' })

const {
  items = [],
  upload = true,
  uploadLabel,
  accept,
  multiple = true,
  direction = 'top',
  alignment = 'start',
  disabled = false
} = defineProps<AiContextPickerProps>()

const emit = defineEmits<AiContextPickerEmits>()

defineSlots<{
  trigger?: () => unknown
  prepend?: (scope: { close: () => void }) => unknown
  default?: (scope: { close: () => void }) => unknown
}>()

const cls = bem('ai-context-picker')
const locale = useAiLocale()
const menuId = useId()
const dropdownRef = useTemplateRef<DropdownExposed>('dropdownRef')
const menuRef = useTemplateRef<HTMLElement>('menuRef')
const triggerBtnRef = useTemplateRef<HTMLButtonElement>('triggerBtnRef')
const filePickerWrapRef = useTemplateRef<HTMLElement>('filePickerWrapRef')

const visible = ref(false)
const activeIndex = ref(-1)

const resolvedUploadLabel = computed(() => uploadLabel ?? locale.value.uploadAttachment)

type MenuEntry =
  | { kind: 'upload'; disabled: boolean }
  | { kind: 'item'; item: AiContextPickerItem; disabled: boolean }

const menuEntries = computed<MenuEntry[]>(() => {
  const list: MenuEntry[] = []
  if (upload) list.push({ kind: 'upload', disabled })
  for (const item of items) {
    list.push({ kind: 'item', item, disabled: Boolean(item.disabled) })
  }
  return list
})

const itemMenuIndex = (idx: number) => (upload ? idx + 1 : idx)

function findEnabledIndex(start: number, step: 1 | -1): number {
  const entries = menuEntries.value
  const len = entries.length
  if (len === 0) return -1
  for (let offset = 0; offset < len; offset++) {
    const idx = (start + offset * step + len) % len
    if (!entries[idx]!.disabled) return idx
  }
  return -1
}

watch(visible, async (open) => {
  if (!open) {
    activeIndex.value = -1
    return
  }
  activeIndex.value = findEnabledIndex(0, 1)
  await nextTick()
  menuRef.value?.focus({ preventScroll: true })
})

/** 关闭下拉面板 */
const close = () => {
  dropdownRef.value?.close()
}

/** 处理本地文件拾取：立即关闭面板并透传原始 File 列表 */
const handlePick = (files: File[]) => {
  close()
  emit('pick-files', files)
}

/** 选中自定义上下文选项 */
const handleSelectItem = (item: AiContextPickerItem) => {
  if (disabled || item.disabled) return
  emit('select', item)
  close()
  triggerBtnRef.value?.focus({ preventScroll: true })
}

const handleHover = (index: number, itemDisabled: boolean) => {
  if (!itemDisabled) activeIndex.value = index
}

const activateEntry = (entry: MenuEntry) => {
  if (entry.disabled) return
  if (entry.kind === 'upload') {
    filePickerWrapRef.value?.querySelector<HTMLInputElement>('input[type="file"]')?.click()
    return
  }
  handleSelectItem(entry.item)
}

const navigateByKey = (e: KeyboardEvent) => {
  const entries = menuEntries.value
  switch (e.key) {
    case 'ArrowDown': {
      if (!entries.length) return
      e.preventDefault()
      const next = activeIndex.value < 0 ? 0 : activeIndex.value + 1
      activeIndex.value = findEnabledIndex(next, 1)
      break
    }
    case 'ArrowUp': {
      if (!entries.length) return
      e.preventDefault()
      const prev = activeIndex.value < 0 ? entries.length - 1 : activeIndex.value - 1
      activeIndex.value = findEnabledIndex(prev, -1)
      break
    }
    case 'Home': {
      if (!entries.length) return
      e.preventDefault()
      activeIndex.value = findEnabledIndex(0, 1)
      break
    }
    case 'End': {
      if (!entries.length) return
      e.preventDefault()
      activeIndex.value = findEnabledIndex(entries.length - 1, -1)
      break
    }
    case 'Enter':
    case ' ': {
      const current = entries[activeIndex.value]
      if (!current || current.disabled) return
      e.preventDefault()
      activateEntry(current)
      break
    }
    case 'Escape': {
      e.preventDefault()
      close()
      triggerBtnRef.value?.focus({ preventScroll: true })
      break
    }
  }
}

const handleTriggerKeyDown = (e: KeyboardEvent) => {
  if (disabled) return
  if (!visible.value) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      dropdownRef.value?.open()
    }
    return
  }
  navigateByKey(e)
}

const handlePanelKeyDown = (e: KeyboardEvent) => {
  if (!visible.value) return
  navigateByKey(e)
}

defineExpose<_AiContextPickerExposed>({ close })
</script>
