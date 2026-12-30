<template>
  <div :class="cls.b">
    <u-icon :size> <Empty /> </u-icon>
    <div>{{ text }}</div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { Empty } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'

import type { EmptyProps } from '../../types'
import { UIcon } from '../icon'

defineOptions({ name: 'UEmpty' })

const { size = 48, text = '暂无数据' } = defineProps<EmptyProps>()

const cls = bem('empty')
</script>
