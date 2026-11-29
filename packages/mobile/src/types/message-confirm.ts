import type {
  MessageConfirmApi,
  MessageConfirmCallbacks,
  MessageConfirmPropsBase
} from '@veltra/ui-shared/message-confirm/types.ts'

export type {
  MessageConfirmAction,
  MessageConfirmEmits,
  MessageConfirmExposed,
  MessageConfirmInstance,
  _MessageConfirmExposed
} from '@veltra/ui-shared/message-confirm/types.ts'

export interface MessageConfirmProps extends MessageConfirmPropsBase {}

export interface MessageConfirmOptions extends MessageConfirmProps, MessageConfirmCallbacks {}

export interface MessageConfirm extends MessageConfirmApi<MessageConfirmProps> {}
