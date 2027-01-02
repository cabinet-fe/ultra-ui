import { setStyles } from '@veltra/utils'
import { nextTick } from 'vue'

/** 按内容高度自适应调整 textarea 高度 */
export function calcTextareaHeight(el: HTMLTextAreaElement): void {
  setStyles(el, { height: 'auto' })
  nextTick(() => {
    const { scrollHeight } = el

    setStyles(el, { overflow: 'hidden', height: `${scrollHeight}px` })
  })
}
