<template>
  <div :class="classList" role="region">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { useCollapse } from '@veltra/ui-shared'
import { ExpandTransition, type ComponentSize } from '@veltra/utils'
import { computed, provide } from 'vue'

import { bem } from '../../shared/bem'
import type { CollapseEmits, CollapseModelValue, CollapseProps } from '../../types/collapse'
import { CollapseDIKey } from './di'

defineOptions({ name: 'UCollapse' })

const props = withDefaults(defineProps<CollapseProps>(), {
  accordion: false,
  defaultCollapseAll: false
})

const emit = defineEmits<CollapseEmits>()

const cls = bem('collapse')

const expandTransition = new ExpandTransition({
  transition: 'height 0.24s cubic-bezier(0.4, 0, 0.2, 1)'
})

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const expandIcon = computed(() => props.expandIcon)

const classList = computed(() => [cls.b, cls.m(size.value)])

const modelValue = defineModel<CollapseModelValue>()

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
