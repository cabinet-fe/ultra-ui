<template>
  <div
    :class="[cls.b, cls.m('vertical'), cls.m(position), cls.m(size), bem.is('rounded', rounded)]"
  >
    <button
      type="button"
      role="tab"
      v-for="(item, index) in items"
      :key="item.key"
      :class="[
        cls.e('item'),
        bem.is('active', model === item.key),
        bem.is('disabled', item.disabled === true)
      ]"
      @click.stop="handleClick(item, index)"
    >
      <slot v-bind="{ item, index }">
        <span :class="cls.e('item-label')">{{ item.name ?? item.key }}</span>
      </slot>
      <span
        v-if="isItemClosable(item)"
        role="button"
        tabindex="0"
        :class="cls.e('close')"
        :aria-label="`close ${item.name ?? item.key}`"
        @click.stop="handleClose(item, index)"
      >
        <u-icon>
          <Close />
        </u-icon>
      </span>
    </button>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { closeTabItem, isTabItemClosable, selectTabItem } from '@veltra/ui-shared/tabs/actions.ts'
import { bem } from '@veltra/utils'

import type { ComponentSize, TabItem, TabsVerticalEmits, TabsVerticalProps } from '../../types'
import { UIcon } from '../icon'

defineOptions({ name: 'UTabsVertical' })

const props = withDefaults(defineProps<TabsVerticalProps>(), {
  position: 'left',
  closable: false,
  rounded: false
})

const emit = defineEmits<TabsVerticalEmits>()

defineSlots<{ default: (props: { item: TabItem; index: number }) => any }>()

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const cls = bem('tabs-bar')

const model = defineModel<string>()

const isItemClosable = (item: TabItem) => isTabItemClosable(item, props.closable)

const handleClick = (item: TabItem, index: number) => {
  selectTabItem(
    item,
    index,
    (key) => {
      model.value = key
    },
    (tab, i) => emit('click', tab, i)
  )
}

const handleClose = (item: TabItem, index: number) => {
  closeTabItem(item, index, (tab, i) => emit('close', tab, i))
}
</script>
