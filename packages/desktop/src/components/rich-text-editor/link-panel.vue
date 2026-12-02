<template>
  <Teleport :to="`#${popperContainerId}`">
    <div
      v-if="visible"
      ref="contentRef"
      :class="cls.e('link-panel')"
      :style="{ zIndex: zIndex() }"
      role="dialog"
      aria-label="链接设置"
      v-click-outside="onClickOutside"
      @keydown.esc.stop.prevent="close"
      @keydown.enter.stop.prevent="submit"
    >
      <div :class="cls.e('link-field')">
        <label :class="cls.e('link-label')" for="u-rte-link-url">链接地址</label>
        <input
          id="u-rte-link-url"
          ref="urlInput"
          v-model="url"
          :class="[cls.e('link-input'), { 'is-invalid': !!error }]"
          placeholder="https://example.com"
          spellcheck="false"
          autocomplete="off"
        />
      </div>

      <div v-if="needsText" :class="cls.e('link-field')">
        <label :class="cls.e('link-label')" for="u-rte-link-text">显示文字</label>
        <input
          id="u-rte-link-text"
          v-model="text"
          :class="cls.e('link-input')"
          placeholder="留空则使用链接地址"
          autocomplete="off"
        />
      </div>

      <label :class="cls.e('link-check')">
        <input v-model="newWindow" type="checkbox" />
        <span>在新窗口打开</span>
      </label>

      <p v-if="error" :class="cls.e('link-error')" role="alert">{{ error }}</p>

      <div :class="cls.e('link-actions')">
        <button
          v-if="mode === 'edit'"
          type="button"
          :class="[cls.e('link-btn'), 'is-danger']"
          @click="remove"
        >
          移除链接
        </button>
        <span :class="cls.e('link-spacer')"></span>
        <button type="button" :class="cls.e('link-btn')" @click="close">取消</button>
        <button type="button" :class="[cls.e('link-btn'), 'is-primary']" @click="submit">
          确定
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script lang="ts" setup>
import './style'
import { usePop } from '@veltra/compositions'
import { vClickOutside } from '@veltra/directives'
import { bem, zIndex } from '@veltra/utils'
import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical'
import type { RangeSelection } from 'lexical'
import { nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'

import { applyLink, readLinkContext, removeLink } from './link'

const props = defineProps<{ editor: LexicalEditor | null }>()

const cls = bem('rich-text-editor')

const visible = ref(false)
const mode = ref<'insert' | 'edit'>('insert')
/** 选区折叠时才需要用户输入显示文字；选中文字时直接包裹选区 */
const needsText = ref(false)
const url = ref('')
const text = ref('')
const newWindow = ref(true)
const error = ref('')

const urlInput = useTemplateRef('urlInput')
const contentRef = shallowRef<HTMLElement>()
const triggerRef = shallowRef<HTMLElement>()

/** 打开弹层时冻结的选区：输入框获得焦点后编辑器选区为空，提交时要把它写回去 */
let savedSelection: RangeSelection | null = null

const { popperContainerId, update } = usePop({
  triggerRef,
  contentRef,
  direction: 'bottom',
  alignment: 'start'
})

watch(contentRef, (el) => {
  if (!el) return
  void update()
  urlInput.value?.focus()
  urlInput.value?.select()
})

function open(trigger: HTMLElement) {
  const editor = props.editor
  if (!editor) return

  const context = readLinkContext(editor)
  mode.value = context.link ? 'edit' : 'insert'
  // 已选中文字时显示文字由选区决定，不再让用户填
  needsText.value = !context.link && context.collapsed
  url.value = context.link?.url ?? ''
  text.value = ''
  newWindow.value = context.link?.newWindow ?? true
  error.value = ''

  savedSelection = editor.getEditorState().read(() => {
    const selection = $getSelection()
    return $isRangeSelection(selection) ? selection.clone() : null
  })

  triggerRef.value = trigger
  visible.value = true
}

function close() {
  visible.value = false
  savedSelection = null
  void nextTick(() => triggerRef.value?.focus())
}

function onClickOutside(event: MouseEvent) {
  // 点工具栏的链接按钮由 open 接管（再次点击等价于关闭由 click-outside 之外的路径处理）
  if (triggerRef.value?.contains(event.target as Node)) return
  close()
}

function submit() {
  const editor = props.editor
  if (!editor) return

  const value = url.value.trim()
  if (!value) {
    error.value = '请输入链接地址'
    urlInput.value?.focus()
    return
  }

  applyLink(
    editor,
    {
      url: value,
      text: needsText.value ? text.value.trim() || undefined : undefined,
      newWindow: newWindow.value
    },
    savedSelection
  )
  visible.value = false
  savedSelection = null
  editor.focus()
}

function remove() {
  const editor = props.editor
  if (!editor) return
  removeLink(editor, savedSelection)
  visible.value = false
  savedSelection = null
  editor.focus()
}

defineExpose({ open, close })
</script>
