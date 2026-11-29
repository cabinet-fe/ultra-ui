<template>
  <div :class="[cls.b, cls.m(position!)]">
    <u-tabs-horizontal
      v-if="isHorizontal"
      v-model="model"
      :items="items"
      :position="horizontalPosition"
      :size="size"
      :closable="closable"
      :block="block"
      :rounded="rounded"
      @click="onClick"
      @close="onClose"
    />
    <u-tabs-vertical
      v-else
      v-model="model"
      :items="items"
      :position="verticalPosition"
      :size="size"
      :closable="closable"
      :rounded="rounded"
      @click="onClick"
      @close="onClose"
    />

    <KeepAlive v-if="keepAlive">
      <component :key="model" :is="renderSlots()" />
    </KeepAlive>
    <component v-else :key="model" :is="renderSlots()" />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { isHorizontalTabsPosition, resolveTabPanel } from '@veltra/ui-shared/tabs/actions.ts'
import { bem } from '@veltra/utils'
import { computed, createVNode } from 'vue'

import type { ComponentSize, TabItem, TabsEmits, TabsProps } from '../../types'
import { UScroll } from '../scroll'
import UTabsHorizontal from './tabs-horizontal.vue'
import UTabsVertical from './tabs-vertical.vue'

defineOptions({ name: 'UTabs' })

const props = withDefaults(defineProps<TabsProps>(), {
  position: 'top',
  closable: false,
  block: false,
  rounded: false,
  keepAlive: false
})

const emit = defineEmits<TabsEmits>()

const slots = defineSlots<Record<string, (props: any) => any>>()

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const cls = bem('tabs')

const model = defineModel<string>()

const isHorizontal = computed(() => isHorizontalTabsPosition(props.position))

/** 避免模板中使用类型断言：收敛 position 到水平 / 垂直子组件所需的子集。 */
const horizontalPosition = computed<'top' | 'bottom'>(() =>
  props.position === 'bottom' ? 'bottom' : 'top'
)

const verticalPosition = computed<'left' | 'right'>(() =>
  props.position === 'right' ? 'right' : 'left'
)

const onClick = (item: TabItem, index: number) => emit('click', item, index)
const onClose = (item: TabItem, index: number) => emit('close', item, index)

const renderSlots = () => {
  const nodes = resolveTabPanel(model.value, slots)
  if (Array.isArray(nodes)) {
    return createVNode(UScroll, { class: cls.e('content') }, { default: () => nodes })
  }
  return nodes
}
</script>
