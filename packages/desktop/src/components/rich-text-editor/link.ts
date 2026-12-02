import { $isLinkNode, $toggleLink, formatUrl, TOGGLE_LINK_COMMAND } from '@lexical/link'
import {
  $createTextNode,
  $findMatchingParent,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_HIGH,
  mergeRegister,
  type LexicalEditor,
  type RangeSelection
} from 'lexical'

/** 链接弹层提交的内容；text 仅在选区折叠（插入模式）时用于生成显示文字 */
export interface RichTextLinkValue {
  url: string
  text?: string
  /** 新窗口打开；true 时补 rel="noopener noreferrer" */
  newWindow?: boolean
}

/** 当前选区所在链接的既有属性，供弹层回显 */
export interface RichTextLinkInfo {
  url: string
  newWindow: boolean
}

/** 打开弹层时的选区形态：决定是「包裹选中文字」还是「以显示文字新建链接」 */
export interface RichTextLinkContext {
  /** 选区已有链接时返回其属性，此时弹层是编辑态 */
  link: RichTextLinkInfo | null
  /** 选区折叠（没有选中文字）：插入前需要用户给出显示文字 */
  collapsed: boolean
}

export function readLinkContext(editor: LexicalEditor): RichTextLinkContext {
  return editor.getEditorState().read(() => {
    const selection = $getSelection()
    if (!$isRangeSelection(selection)) return { link: null, collapsed: true }

    const parent = $findMatchingParent(selection.anchor.getNode(), $isLinkNode)
    return {
      link:
        parent && $isLinkNode(parent)
          ? { url: parent.getURL(), newWindow: parent.getTarget() === '_blank' }
          : null,
      collapsed: selection.isCollapsed()
    }
  })
}

/** 应用链接（须在 editor.update 内调用）：有选区则包裹选中文字，折叠则以 text 插入新链接 */
export function $applyLink({ url, text, newWindow }: RichTextLinkValue): boolean {
  // 从未聚焦过编辑器（或选区已被弹层输入框抢走又没冻结成功）时补一个文末选区，
  // 否则命令静默 no-op，用户点「确定」什么都没发生
  if (!$getSelection()) $getRoot().selectEnd()

  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return false

  const href = url.trim()
  if (!href) return false

  const attributes = newWindow
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : { target: null, rel: null }

  if (selection.isCollapsed()) {
    const label = text?.trim() || href
    const textNode = $createTextNode(label)
    selection.insertNodes([textNode])
    textNode.select(0, label.length)
  }

  $toggleLink({ url: formatUrl(href), ...attributes })
  return true
}

/**
 * 弹层内的确认 / 移除需要作用在打开弹层时的选区上：输入框获得焦点后编辑器选区已被清空，
 * 因此先把冻结的选区写回去，再执行修改。
 */
function withSelection(editor: LexicalEditor, selection: RangeSelection | null, fn: () => void) {
  editor.update(() => {
    if (selection) $setSelection(selection.clone())
    fn()
  })
}

export function applyLink(
  editor: LexicalEditor,
  value: RichTextLinkValue,
  selection: RangeSelection | null = null
): void {
  withSelection(editor, selection, () => $applyLink(value))
}

export function removeLink(editor: LexicalEditor, selection: RangeSelection | null = null): void {
  withSelection(editor, selection, () => $toggleLink(null))
}

/**
 * 注册链接命令与点击行为。
 * Lexical 0.53 的 registerRichText 不再内置 TOGGLE_LINK_COMMAND 监听（改由 extension
 * 注册），只注册 LinkNode 而不挂监听时 dispatchCommand 无人响应，插入链接静默失效。
 */
export function registerLinkBehaviors(editor: LexicalEditor): () => void {
  // 拖选链接文字时浏览器在松手后也会派发 click，此时不应打开链接。CLICK_COMMAND 里的
  // DOM 选区已被 Lexical 同步过（不可靠），改为比较「按下点」与「click 落点」的位移；
  // 坐标是视口绝对值，与具体节点无关，所以用 document 级监听记录即可。
  const DRAG_THRESHOLD = 4
  let downX = Number.NaN
  let downY = Number.NaN

  const onDocumentMouseDown = (event: MouseEvent) => {
    downX = event.clientX
    downY = event.clientY
  }
  document.addEventListener('mousedown', onDocumentMouseDown, true)

  return mergeRegister(
    () => document.removeEventListener('mousedown', onDocumentMouseDown, true),
    editor.registerCommand(
      TOGGLE_LINK_COMMAND,
      (payload) => {
        if (payload === null) {
          $toggleLink(null)
          return true
        }
        return $applyLink(
          typeof payload === 'string'
            ? { url: payload }
            : { url: payload.url, newWindow: payload.target === '_blank' }
        )
      },
      COMMAND_PRIORITY_EDITOR
    ),
    // contenteditable 里的 <a> 点击默认会整页导航，编辑态 / 只读态都要拦下改走新窗口，
    // 否则当前页面（含未保存的编辑内容）被替换掉
    editor.registerCommand(
      CLICK_COMMAND,
      (event) => {
        const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
        if (!anchor) return false
        // 一律阻止默认行为：放行就会在当前页导航
        event.preventDefault()
        // detail > 0 才是真实鼠标点击；拖选后补发的 click 落点远离按下点，只需吞掉不打开
        const dragged =
          event.detail > 0 &&
          Number.isFinite(downX) &&
          Math.hypot(event.clientX - downX, event.clientY - downY) > DRAG_THRESHOLD
        if (dragged) return true
        window.open(anchor.getAttribute('href') ?? '', '_blank', 'noopener,noreferrer')
        return true
      },
      COMMAND_PRIORITY_HIGH
    )
  )
}
