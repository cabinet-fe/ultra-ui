import type {
  MessageApi,
  MessageCallbacks,
  MessagePropsBase
} from '@veltra/ui-shared/message/types.ts'

export type {
  MessageEmits,
  MessageExposed,
  MessageInstance,
  MessageType,
  _MessageExposed
} from '@veltra/ui-shared/message/types.ts'

export interface MessageProps extends MessagePropsBase {}

export type MessageOptions = MessageProps & MessageCallbacks

export interface Message extends MessageApi<MessageProps> {}
