<template>
  <div :class="className">
    <toolbar
      v-if="!isReadonly && toolbarItems.length > 0"
      :editor="editor"
      :toolbar="toolbarItems"
      :disabled="isDisabled"
      :can-insert-image="acceptsImage"
      :insert-images="insertImages"
    />
    <div :class="cls.e('content')">
      <div
        ref="editorContainer"
        :class="cls.e('editable')"
        :contenteditable="!isDisabled && !isReadonly"
      ></div>
      <div v-if="showPlaceholder" :class="cls.e('placeholder')">
        {{ placeholder }}
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import './style'
import type { ToolbarItem } from '../../types'

const LEXICAL_THEME = {
  paragraph: 'u-rte-paragraph',
  heading: {
    h1: 'u-rte-h1',
    h2: 'u-rte-h2',
    h3: 'u-rte-h3',
    h4: 'u-rte-h4',
    h5: 'u-rte-h5',
    h6: 'u-rte-h6'
  },
  text: {
    bold: 'u-rte-bold',
    italic: 'u-rte-italic',
    underline: 'u-rte-underline',
    strikethrough: 'u-rte-strikethrough'
  },
  list: {
    ul: 'u-rte-ul',
    ol: 'u-rte-ol',
    listitem: 'u-rte-li',
    nested: { listitem: 'u-rte-li--nested' }
  },
  quote: 'u-rte-blockquote',

  link: 'u-rte-link',
  image: 'u-rte-image'
}

const DEFAULT_TOOLBAR: ToolbarItem[] = [
  'undo',
  'redo',
  '|',
  'heading',
  '|',
  'bold',
  'italic',
  'underline',
  'strikethrough',
  '|',
  'bullet-list',
  'ordered-list',
  '|',
  'blockquote',
  '|',
  'link',
  '|',
  'image'
]
</script>

<script lang="ts" setup>
import { registerHistory, createEmptyHistoryState } from '@lexical/history'
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html'
import { LinkNode, AutoLinkNode } from '@lexical/link'
import { ListNode, ListItemNode, registerList } from '@lexical/list'
import { registerRichText } from '@lexical/rich-text'
import { HeadingNode, QuoteNode } from '@lexical/rich-text'
import { useFormFallbackProps } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { injectFormContext } from '@veltra/utils'
import {
  $createRangeSelection,
  $getRoot,
  $createParagraphNode,
  $getSelection,
  $isNodeSelection,
  $nodesOfType,
  $setSelection,
  COMMAND_PRIORITY_HIGH,
  DROP_COMMAND,
  PASTE_COMMAND,
  createEditor,
  type LexicalEditor
} from 'lexical'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'

import type { RichTextEditorProps, ToolbarItem } from '../../types'
import { $isDocumentEmpty } from './editor-content'
import {
  createImageResolver,
  imageMaxSize,
  insertImagesWithResolver,
  pickImageFiles
} from './image-insert'
import { ImageNode, gcImageObjectUrls, revokeImageObjectUrls } from './image-node'
import { registerLinkBehaviors } from './link'
import Toolbar from './toolbar.vue'
import { useImageResize } from './use-image-resize'

const props = withDefaults(defineProps<RichTextEditorProps>(), {
  disabled: undefined,
  readonly: undefined,
  format: 'html',
  toolbar: () => DEFAULT_TOOLBAR,
  placeholder: '',
  image: false
})

const model = defineModel<string>()

const cls = bem('rich-text-editor')

const { formProps } = injectFormContext()

const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props])

const isDisabled = computed(() => !!disabled.value)
const isReadonly = computed(() => !!readonly.value)

const className = computed<string[]>(() => [
  cls.b,
  cls.m(size.value),
  bem.is('disabled', isDisabled.value),
  bem.is('readonly', isReadonly.value)
])

/** 「文件 → 图片地址」解析器；未配置 upload / base64 时为 null，此时不提供任何图片入口 */
const imageResolver = computed(() => createImageResolver(props.image))

const acceptsImage = computed(() => !!imageResolver.value && !isDisabled.value && !isReadonly.value)

const toolbarItems = computed<ToolbarItem[]>(() => {
  const items = props.toolbar ?? DEFAULT_TOOLBAR
  return acceptsImage.value ? items : items.filter((item) => item !== 'image')
})

const editorContainer = useTemplateRef('editorContainer')
const editor = shallowRef<LexicalEditor | null>(null)
const showPlaceholder = ref(true)

let isComposing = false
/** 程序化回写 / 上传期间挂起 model 同步，避免把内部状态回吐成一次用户输入 */
let suppressModelSync = false
/** 进行中的图片上传批次数：期间不发 model，避免把 blob: 预览地址写进 v-model */
let uploadingBatches = 0
let cleanupFns: (() => void)[] = []

useImageResize(editor, () => acceptsImage.value)

function insertImages(files: File[]) {
  const editorInstance = editor.value
  const resolve = imageResolver.value
  if (!editorInstance || !resolve) return

  const config = props.image
  uploadingBatches++
  void insertImagesWithResolver(editorInstance, files, resolve, imageMaxSize(config))
    .then((errors) => {
      if (!errors.length) return
      const onError = config ? config.onError : undefined
      errors.forEach((error) => {
        if (onError) onError(error)
        else console.error(`[URichTextEditor] ${error.reason}`)
      })
    })
    .finally(() => {
      uploadingBatches--
      // 全部批次结束后再同步一次：此时内容里已是正式地址，不会把 blob: 写入 v-model
      if (uploadingBatches === 0) syncModel(editorInstance)
    })
}

function syncModel(editorInstance: LexicalEditor) {
  if (isComposing || suppressModelSync) return
  const value = serializeContent(editorInstance)
  if (value === model.value) return
  suppressModelSync = true
  model.value = value
  queueMicrotask(() => {
    suppressModelSync = false
  })
}

function initEditor() {
  if (!editorContainer.value) return

  const editorInstance = createEditor({
    namespace: 'URichTextEditor',
    theme: LEXICAL_THEME,
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode, AutoLinkNode, ImageNode],
    editable: !isDisabled.value && !isReadonly.value,
    onError: (error: Error) => {
      console.error('Lexical error:', error)
    }
  })

  editorInstance.setRootElement(editorContainer.value)

  cleanupFns.push(registerRichText(editorInstance))
  cleanupFns.push(registerList(editorInstance))
  cleanupFns.push(registerLinkBehaviors(editorInstance))
  cleanupFns.push(registerHistory(editorInstance, createEmptyHistoryState(), 300))

  cleanupFns.push(
    editorInstance.registerCommand(
      PASTE_COMMAND,
      (event) => {
        if (!acceptsImage.value) return false
        const files = pickImageFiles(event.clipboardData?.files)
        if (!files.length) return false
        insertImages(files)
        event.preventDefault()
        return true
      },
      COMMAND_PRIORITY_HIGH
    ),
    editorInstance.registerCommand(
      DROP_COMMAND,
      (event) => {
        if (!acceptsImage.value) return false
        const files = pickImageFiles(event.dataTransfer?.files)
        if (!files.length) return false
        // 先把光标落到落点，再插入
        const range = document.caretRangeFromPoint(event.clientX, event.clientY)
        if (range) {
          editorInstance.update(() => {
            const selection = $createRangeSelection()
            selection.applyDOMRange(range)
            $setSelection(selection)
          })
        }
        insertImages(files)
        event.preventDefault()
        return true
      },
      COMMAND_PRIORITY_HIGH
    )
  )

  // Set initial value
  if (model.value) {
    setEditorContent(editorInstance, model.value)
  }

  cleanupFns.push(
    editorInstance.registerUpdateListener(({ editorState }) => {
      editorState.read(
        () => {
          showPlaceholder.value = $isDocumentEmpty()
          // 本地预览地址从内容里移除后立即释放，避免上传大量图片时泄漏
          const alive = new Set($nodesOfType(ImageNode).map((node) => node.getSrc()))
          gcImageObjectUrls(editorInstance, alive)
        },
        { editor: editorInstance }
      )

      // 上传未结束时内容里还是 blob: 预览地址，等替换成正式地址后再同步
      if (uploadingBatches === 0) syncModel(editorInstance)
    })
  )

  const rootElement = editorInstance.getRootElement()
  if (rootElement) {
    const onCompositionStart = () => {
      isComposing = true
    }
    const onCompositionEnd = () => {
      isComposing = false
    }
    rootElement.addEventListener('compositionstart', onCompositionStart)
    rootElement.addEventListener('compositionend', onCompositionEnd)
    cleanupFns.push(() => {
      rootElement.removeEventListener('compositionstart', onCompositionStart)
      rootElement.removeEventListener('compositionend', onCompositionEnd)
    })
  }

  editor.value = editorInstance
}

function setEditorContent(editorInstance: LexicalEditor, value: string) {
  editorInstance.update(() => {
    const root = $getRoot()
    root.clear()

    if (props.format === 'json') {
      try {
        const parsedState = editorInstance.parseEditorState(value)
        editorInstance.setEditorState(parsedState)
      } catch {
        // If JSON parse fails, treat as empty
        root.append($createParagraphNode())
      }
    } else {
      const parser = new DOMParser()
      const dom = parser.parseFromString(value, 'text/html')
      const nodes = $generateNodesFromDOM(editorInstance, dom)
      root.append(...nodes)
    }
  })
}

function serializeContent(editorInstance: LexicalEditor): string {
  return editorInstance.read(() =>
    props.format === 'json'
      ? JSON.stringify(editorInstance.getEditorState().toJSON())
      : $generateHtmlFromNodes(editorInstance)
  )
}

watch(model, (newVal) => {
  if (!editor.value || isComposing) return

  const editorInstance = editor.value

  // Compare current content to avoid circular updates
  const currentValue = serializeContent(editorInstance)

  if (currentValue !== newVal) {
    suppressModelSync = true
    setEditorContent(editorInstance, newVal ?? '')
    queueMicrotask(() => {
      suppressModelSync = false
    })
  }
})

watch([isDisabled, isReadonly], () => {
  if (!editor.value) return
  editor.value.setEditable(!isDisabled.value && !isReadonly.value)
  if (isDisabled.value || isReadonly.value) {
    // 切出可编辑态时取消可能残留的图片选中
    editor.value.update(() => {
      if ($isNodeSelection($getSelection())) $setSelection(null)
    })
  }
})

onMounted(() => {
  initEditor()
})

onBeforeUnmount(() => {
  cleanupFns.forEach((fn) => fn())
  cleanupFns = []
  if (editor.value) revokeImageObjectUrls(editor.value)
  editor.value = null
})
</script>
