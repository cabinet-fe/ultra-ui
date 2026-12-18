<template>
  <td
    :class="cellClass"
    :style="style"
    :rowspan="rowspan"
    :colspan="colspan"
    v-if="rowspan !== 0 && colspan !== 0"
  >
    <div :class="contentCls">
      <slot />
    </div>
  </td>
</template>

<script lang="ts">
import { bem, withUnit } from '@veltra/utils'

const contentCls = bem('table').e('cell-content')
</script>

<script lang="ts" setup>
import './style'
import { computed } from 'vue'

defineOptions({ name: 'UTableCell' })

/**
 * B2: TableCell 去 inject 化。
 *
 * 原先每个可见单元格都会执行 `inject(TableDIKey)` 并在模板中调用 `getCellClass(column)`，
 * 在 30 列场景下每次滚动每行产生 30 次 inject / 30 次类名拼接。
 * 父组件 `TableRow` 已经持有注入上下文，直接把 `cellClass` 传下来即可；
 * 这里变成「完全受控」的纯渲染单元。
 */
const { left, right, cellStyle } = defineProps<{
  cellClass: string
  left?: number
  right?: number
  cellStyle?: Record<string, string>
  rowspan?: number
  colspan?: number
}>()

const style = computed(() => ({
  ...cellStyle,
  left: withUnit(left, 'px'),
  right: withUnit(right, 'px')
}))
</script>
