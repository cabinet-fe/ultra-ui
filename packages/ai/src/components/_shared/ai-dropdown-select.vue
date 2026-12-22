<template>
  <UDropdown
    ref="dropdownRef"
    v-model:visible="visible"
    :class="cls.b"
    trigger="click"
    :direction
    :alignment
    :disabled
    :width
    :min-width="minWidth"
    :content-class="[cls.e('panel'), panelClass]"
    @keydown="handlePanelKeyDown"
  >
    <template #trigger>
      <slot
        name="trigger"
        :visible="visible"
        :selected="selectedOption"
        :listbox-id="listboxId"
        :handle-key-down="handleTriggerKeyDown"
      >
        <button
          ref="triggerBtnRef"
          type="button"
          :class="[cls.e('trigger'), bem.is('disabled', disabled)]"
          :disabled
          aria-haspopup="listbox"
          :aria-expanded="visible"
          :aria-controls="listboxId"
          @keydown="handleTriggerKeyDown"
        >
          <span :class="cls.e('trigger-label')">
            {{ selectedOption?.label ?? modelValue ?? placeholder }}
          </span>
          <UIcon :class="cls.e('trigger-arrow')">
            <ArrowDown />
          </UIcon>
        </button>
      </slot>
    </template>

    <template #content>
      <slot name="prepend" :close="close" />

      <UScroll :class="cls.e('list-wrap')">
        <div
          ref="listboxRef"
          :id="listboxId"
          :class="cls.e('list')"
          role="listbox"
          tabindex="-1"
          :aria-label="label"
          :aria-activedescendant="activeOptionId"
        >
          <div
            v-for="(option, index) in options"
            :id="`${listboxId}-opt-${index}`"
            :key="option.value"
            role="option"
            :aria-selected="option.value === modelValue"
            :aria-disabled="option.disabled || undefined"
            :class="[
              cls.e('option'),
              bem.is('active', option.value === modelValue),
              bem.is('highlighted', index === activeIndex),
              bem.is('disabled', !!option.disabled)
            ]"
            @mouseenter="handleOptionHover(index, option)"
            @click="handleSelect(option)"
          >
            <slot
              name="option"
              :option="option"
              :active="option.value === modelValue"
              :highlighted="index === activeIndex"
            >
              <UIcon v-if="option.icon" :class="cls.e('option-icon')">
                <component :is="option.icon" />
              </UIcon>
              <div :class="cls.e('option-body')">
                <div :class="cls.e('option-head')">
                  <span :class="cls.e('option-label')">{{ option.label }}</span>
                  <UIcon
                    v-if="showCheck && option.value === modelValue"
                    :class="cls.e('option-check')"
                  >
                    <Check />
                  </UIcon>
                </div>
                <div v-if="option.description" :class="cls.e('option-desc')">
                  {{ option.description }}
                </div>
              </div>
            </slot>
          </div>
        </div>
      </UScroll>

      <slot name="append" :close="close" />
    </template>
  </UDropdown>
</template>

<script lang="ts" setup>
import { type DropdownExposed, UDropdown, UIcon, UScroll } from '@veltra/desktop'
import { ArrowDown, Check } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, nextTick, ref, useId, useTemplateRef, watch, type Component } from 'vue'

defineOptions({ name: 'AiDropdownSelect' })

export interface AiDropdownSelectOption {
  value: string
  label: string
  description?: string
  icon?: Component
  disabled?: boolean
}

export interface AiDropdownSelectProps {
  options: readonly AiDropdownSelectOption[]
  modelValue?: string
  placeholder?: string
  direction?: 'top' | 'bottom' | 'left' | 'right'
  alignment?: 'start' | 'center' | 'end'
  disabled?: boolean
  width?: string
  minWidth?: string
  /** listbox 无障碍标签 */
  label?: string
  /** 选中项是否显示对勾图标，默认 true */
  showCheck?: boolean
  /** 面板额外类名 */
  panelClass?: unknown
}

const {
  options,
  modelValue,
  placeholder = '',
  direction = 'top',
  alignment = 'end',
  disabled = false,
  width = 'auto',
  minWidth = '160px',
  label,
  showCheck = true,
  panelClass
} = defineProps<AiDropdownSelectProps>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  select: [option: AiDropdownSelectOption]
}>()

defineSlots<{
  trigger?: (scope: {
    visible: boolean
    selected: AiDropdownSelectOption | undefined
    listboxId: string
    handleKeyDown: (e: KeyboardEvent) => void
  }) => unknown
  prepend?: (scope: { close: () => void }) => unknown
  option?: (scope: {
    option: AiDropdownSelectOption
    active: boolean
    highlighted: boolean
  }) => unknown
  append?: (scope: { close: () => void }) => unknown
}>()

const cls = bem('ai-dropdown-select')
const listboxId = useId()
const dropdownRef = useTemplateRef<DropdownExposed>('dropdownRef')
const listboxRef = useTemplateRef<HTMLElement>('listboxRef')
const triggerBtnRef = useTemplateRef<HTMLButtonElement>('triggerBtnRef')

const visible = ref(false)
const activeIndex = ref(-1)

const selectedOption = computed(() => options.find((item) => item.value === modelValue))

const activeOptionId = computed(() =>
  activeIndex.value >= 0 && activeIndex.value < options.length
    ? `${listboxId}-opt-${activeIndex.value}`
    : undefined
)

function findEnabledIndex(start: number, step: 1 | -1): number {
  const len = options.length
  if (len === 0) return -1
  for (let offset = 0; offset < len; offset++) {
    const idx = (start + offset * step + len) % len
    if (!options[idx]!.disabled) return idx
  }
  return -1
}

function syncInitialHighlight() {
  const selectedIdx = options.findIndex((item) => item.value === modelValue && !item.disabled)
  activeIndex.value = selectedIdx >= 0 ? selectedIdx : findEnabledIndex(0, 1)
}

watch(visible, async (open) => {
  if (!open) return
  syncInitialHighlight()
  await nextTick()
  listboxRef.value?.focus({ preventScroll: true })
})

const open = () => {
  if (disabled) return
  dropdownRef.value?.open()
}

const close = () => {
  dropdownRef.value?.close()
}

const handleOptionHover = (index: number, option: AiDropdownSelectOption) => {
  if (!option.disabled) activeIndex.value = index
}

const handleSelect = (option: AiDropdownSelectOption) => {
  if (disabled || option.disabled) return
  emit('update:modelValue', option.value)
  emit('select', option)
  close()
  triggerBtnRef.value?.focus({ preventScroll: true })
}

const navigateByKey = (e: KeyboardEvent) => {
  if (options.length === 0) return
  switch (e.key) {
    case 'ArrowDown': {
      e.preventDefault()
      const next = activeIndex.value < 0 ? 0 : activeIndex.value + 1
      activeIndex.value = findEnabledIndex(next, 1)
      break
    }
    case 'ArrowUp': {
      e.preventDefault()
      const prev = activeIndex.value < 0 ? options.length - 1 : activeIndex.value - 1
      activeIndex.value = findEnabledIndex(prev, -1)
      break
    }
    case 'Home': {
      e.preventDefault()
      activeIndex.value = findEnabledIndex(0, 1)
      break
    }
    case 'End': {
      e.preventDefault()
      activeIndex.value = findEnabledIndex(options.length - 1, -1)
      break
    }
    case 'Enter':
    case ' ': {
      e.preventDefault()
      const current = options[activeIndex.value]
      if (current && !current.disabled) handleSelect(current)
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
      open()
    }
    return
  }
  navigateByKey(e)
}

const handlePanelKeyDown = (e: KeyboardEvent) => {
  if (!visible.value) return
  navigateByKey(e)
}

defineExpose({ open, close })
</script>
