<template>
  <div :class="classList" role="region">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFormFallbackProps, useModel } from '@veltra/compositions'
import { useCollapse } from '@veltra/ui-shared'
import { bem, ExpandTransition } from '@veltra/utils'
import { computed, provide } from 'vue'

import type { CollapseEmits, CollapseModelValue, CollapseProps } from '../../types'
import { CollapseDIKey } from './di'

defineOptions({ name: 'UCollapse' })

const props = withDefaults(defineProps<CollapseProps>(), {
  accordion: false,
  defaultCollapseAll: false
})
const emit = defineEmits<CollapseEmits>()

const cls = bem('collapse')

// 高度与 opacity 同一 transition 串：expand()/collapse() 路径的淡入由 collapse-item 手动驱动
const expandTransition = new ExpandTransition({
  transition:
    'height 0.24s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.18s cubic-bezier(0.4, 0, 0.2, 1)'
})

const { size } = useFormFallbackProps([props], { size: 'default' })

const expandIcon = computed(() => props.expandIcon)

const classList = computed(() => [cls.b, cls.m(size.value)])

const modelValue = useModel<CollapseProps, 'modelValue'>({ props, emit, propName: 'modelValue' })

const { activeValues, toggle, register, unregister } = useCollapse({
  accordion: () => props.accordion,
  defaultCollapseAll: () => props.defaultCollapseAll,
  modelValue,
  onChange: (next: CollapseModelValue) => emit('change', next)
})

provide(CollapseDIKey, {
  cls,
  size,
  expandIcon,
  activeValues,
  toggle,
  expandTransition,
  register,
  unregister
})
</script>
