import { $getRoot, $isParagraphNode } from 'lexical'

/**
 * 文档是否为空（显示占位文本的前提）。
 * 只认「根下唯一一个空段落」这一种空态：插入空列表 / 空引用后根下是别的块，
 * 视觉上已有块级内容（列表符号、引用条），此时再显示占位文本会与块内容重叠。
 */
export function $isDocumentEmpty(): boolean {
  const children = $getRoot().getChildren()
  if (children.length === 0) return true
  if (children.length > 1) return false

  const [only] = children
  return $isParagraphNode(only) && only.isEmpty()
}
