<template>
  <div :class="cls.e('toolbar')">
    <template v-for="(item, index) in toolbar" :key="index">
      <div v-if="item === '|'" :class="cls.e('separator')"></div>

      <div v-else-if="item === 'heading'" :class="[cls.e('toolbar-dropdown')]">
        <select
          :class="[cls.e('heading-select'), { 'is-disabled': disabled }]"
          :value="activeHeading"
          :disabled="disabled"
          aria-label="段落格式"
          @change="onHeadingChange"
        >
          <option value="paragraph">正文</option>
          <option value="h1">标题 1</option>
          <option value="h2">标题 2</option>
          <option value="h3">标题 3</option>
          <option value="h4">标题 4</option>
          <option value="h5">标题 5</option>
          <option value="h6">标题 6</option>
        </select>
      </div>

      <button
        v-else
        :ref="(el) => setButtonRef(item, el)"
        type="button"
        :class="[
          cls.e('toolbar-btn'),
          { 'is-active': isActive(item) },
          { 'is-disabled': disabled }
        ]"
        :disabled="disabled"
        :title="getTitle(item)"
        :aria-label="getTitle(item)"
        :aria-pressed="isActive(item) || undefined"
        @click="onToolbarAction(item, $event)"
      >
        <span :class="cls.e('toolbar-icon')" v-html="getIcon(item)"></span>
      </button>
    </template>

    <input
      v-if="canInsertImage"
      ref="imageInput"
      type="file"
      accept="image/*"
      multiple
      hidden
      @change="onImageChange"
    />

    <link-panel ref="linkPanel" :editor="editor" />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { $isLinkNode } from '@lexical/link'
import { INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND, ListNode } from '@lexical/list'
import {
  $createHeadingNode,
  $isHeadingNode,
  $createQuoteNode,
  $isQuoteNode
} from '@lexical/rich-text'
import type { HeadingTagType } from '@lexical/rich-text'
import { $setBlocksType } from '@lexical/selection'
import { $getNearestNodeOfType } from '@lexical/utils'
import { bem } from '@veltra/utils'
import {
  $createParagraphNode,
  $findMatchingParent,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
  type LexicalEditor,
  type RangeSelection
} from 'lexical'
import { onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'

import type { ToolbarItem } from '../../types'
import LinkPanel from './link-panel.vue'

const props = defineProps<{
  editor: LexicalEditor | null
  toolbar: ToolbarItem[]
  disabled: boolean
  /** 配置了图片上传 / base64 才显示图片按钮，否则完全不出现 */
  canInsertImage: boolean
  insertImages: (files: File[]) => void
}>()

const cls = bem('rich-text-editor')

const imageInput = useTemplateRef('imageInput')
const linkPanel = useTemplateRef('linkPanel')

const isBold = ref(false)
const isItalic = ref(false)
const isUnderline = ref(false)
const isStrikethrough = ref(false)
const isLink = ref(false)
const isBulletList = ref(false)
const isOrderedList = ref(false)
const isBlockquote = ref(false)
const activeHeading = ref('paragraph')

const buttonRefs = new Map<ToolbarItem, HTMLElement>()

let cleanupListener: (() => void) | null = null

function setButtonRef(item: ToolbarItem, el: unknown) {
  if (el instanceof HTMLElement) buttonRefs.set(item, el)
  else buttonRefs.delete(item)
}

/** 从未进过编辑器（无选区）时，命令会静默 no-op：先补一个落在文末的选区 */
function ensureSelection(editorInstance: LexicalEditor) {
  if (editorInstance.getEditorState().read($getSelection)) return
  editorInstance.update(() => $getRoot().selectEnd())
}

function setupListener(editorInstance: LexicalEditor) {
  cleanupListener?.()
  syncToolbarState(editorInstance)
  cleanupListener = editorInstance.registerUpdateListener(({ editorState }) => {
    editorState.read(
      () => {
        // 选区落在弹层输入框里时编辑器无选区，保留上一次激活态，
        // 避免打开链接弹层后按钮闪成未激活
        const selection = $getSelection()
        if ($isRangeSelection(selection)) updateToolbarState(selection)
      },
      { editor: editorInstance }
    )
  })
}

function syncToolbarState(editorInstance: LexicalEditor) {
  editorInstance.getEditorState().read(() => {
    const selection = $getSelection()
    if ($isRangeSelection(selection)) updateToolbarState(selection)
  })
}

function updateToolbarState(selection: RangeSelection) {
  isBold.value = selection.hasFormat('bold')
  isItalic.value = selection.hasFormat('italic')
  isUnderline.value = selection.hasFormat('underline')
  isStrikethrough.value = selection.hasFormat('strikethrough')

  const anchorNode = selection.anchor.getNode()
  const element =
    anchorNode.getKey() === 'root' ? anchorNode : anchorNode.getTopLevelElementOrThrow()

  activeHeading.value = $isHeadingNode(element) ? element.getTag() : 'paragraph'

  const parentList = $getNearestNodeOfType(anchorNode, ListNode)
  isBulletList.value = parentList?.getListType() === 'bullet'
  isOrderedList.value = parentList?.getListType() === 'number'

  isBlockquote.value = $isQuoteNode(element)

  const link = $findMatchingParent(anchorNode, $isLinkNode)
  isLink.value = !!link && $isLinkNode(link)
}

watch(
  () => props.editor,
  (editorInstance) => {
    if (editorInstance) setupListener(editorInstance)
  },
  { immediate: true }
)

function isActive(item: ToolbarItem): boolean {
  switch (item) {
    case 'bold':
      return isBold.value
    case 'italic':
      return isItalic.value
    case 'underline':
      return isUnderline.value
    case 'strikethrough':
      return isStrikethrough.value
    case 'bullet-list':
      return isBulletList.value
    case 'ordered-list':
      return isOrderedList.value
    case 'blockquote':
      return isBlockquote.value
    case 'link':
      return isLink.value
    default:
      return false
  }
}

function onToolbarAction(item: ToolbarItem, event: MouseEvent) {
  const editorInstance = props.editor
  if (!editorInstance || props.disabled) return

  switch (item) {
    case 'bold':
    case 'italic':
    case 'underline':
    case 'strikethrough':
    case 'code':
      ensureSelection(editorInstance)
      editorInstance.dispatchCommand(FORMAT_TEXT_COMMAND, item)
      break
    case 'bullet-list':
      ensureSelection(editorInstance)
      editorInstance.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)
      break
    case 'ordered-list':
      ensureSelection(editorInstance)
      editorInstance.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)
      break
    case 'blockquote':
      editorInstance.update(() => {
        if (!$getSelection()) $getRoot().selectEnd()
        const selection = $getSelection()
        if (!$isRangeSelection(selection)) return
        $setBlocksType(selection, () =>
          isBlockquote.value ? $createParagraphNode() : $createQuoteNode()
        )
      })
      break
    case 'link':
      // 点击按钮会让编辑器失焦，先取回焦点再开弹层，弹层内部会冻结当前选区
      editorInstance.focus()
      linkPanel.value?.open(event.currentTarget as HTMLElement)
      return
    case 'image':
      imageInput.value?.click()
      return
    case 'undo':
      editorInstance.dispatchCommand(UNDO_COMMAND, undefined)
      break
    case 'redo':
      editorInstance.dispatchCommand(REDO_COMMAND, undefined)
      break
  }

  editorInstance.focus()
}

function onImageChange(event: Event) {
  const input = event.target as HTMLInputElement
  const files = input.files ? Array.from(input.files) : []
  if (files.length) props.insertImages(files)
  // 允许重复选择同一文件
  input.value = ''
}

function onHeadingChange(event: Event) {
  const editorInstance = props.editor
  if (!editorInstance || props.disabled) return

  const value = (event.target as HTMLSelectElement).value

  editorInstance.update(() => {
    const selection = $getSelection()
    if (!$isRangeSelection(selection)) return
    $setBlocksType(selection, () =>
      value === 'paragraph' ? $createParagraphNode() : $createHeadingNode(value as HeadingTagType)
    )
  })

  editorInstance.focus()
}

function getTitle(item: ToolbarItem): string {
  const titles: Record<string, string> = {
    bold: '加粗',
    italic: '斜体',
    underline: '下划线',
    strikethrough: '删除线',
    code: '行内代码',
    'bullet-list': '无序列表',
    'ordered-list': '有序列表',
    blockquote: '引用',
    'code-block': '代码块',
    link: isLink.value ? '编辑链接' : '插入链接',
    image: '插入图片',
    undo: '撤销',
    redo: '重做'
  }
  return titles[item] ?? item
}

function getIcon(item: ToolbarItem): string {
  const icons: Record<string, string> = {
    bold: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>',
    italic:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>',
    underline:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>',
    strikethrough:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/></svg>',
    code: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    'bullet-list':
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
    'ordered-list':
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>',
    blockquote:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3z"/></svg>',
    'code-block':
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="18" rx="2"/><path d="m8 10-3 2 3 2"/><path d="m16 10 3 2-3 2"/><path d="m13 7-2 10"/></svg>',
    link: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    image:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    undo: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    redo: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>'
  }
  return icons[item] ?? ''
}

onBeforeUnmount(() => {
  cleanupListener?.()
  cleanupListener = null
  buttonRefs.clear()
})
</script>
