import { shallowRef, type ShallowRef } from 'vue'

import type { ScrollPosition } from '../../types'

interface UseColumnFixedReturned {
  leftFixed: ShallowRef<boolean>
  rightFixed: ShallowRef<boolean>
  handleScroll: (e: Required<ScrollPosition>) => void
}

export function useFixedColumns(): UseColumnFixedReturned {
  const leftFixed = shallowRef(false)
  const rightFixed = shallowRef(false)

  const handleScroll = (e: Required<ScrollPosition>) => {
    const nextLeft = e.x > 0
    // 精度修正：浏览器滚动条最后 1px 的误差
    const nextRight = !(e.cw + e.x + 1 >= e.sw)

    if (nextLeft !== leftFixed.value) leftFixed.value = nextLeft
    if (nextRight !== rightFixed.value) rightFixed.value = nextRight
  }

  return { leftFixed, rightFixed, handleScroll }
}
