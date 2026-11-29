export type {
  AvatarEmits,
  AvatarExposed,
  AvatarProps,
  AvatarShape,
  _AvatarExposed
} from '@veltra/ui-shared/avatar/types.ts'

export interface AvatarGroupProps {
  /** 最多展示的头像个数，超出部分以 +N 形式收起 */
  max?: number
}
