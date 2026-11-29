import { createMessage } from '@veltra/ui-shared/message/create-message.js'
import { bem } from '@veltra/utils'

import type { Message, MessageProps } from '../../types'
import UMessageBox from './message-box.vue'

const cls = bem('message')

export const message: Message = createMessage<MessageProps>({
  containerClass: cls.e('container'),
  Box: UMessageBox,
  mount: (container) => {
    document.body.appendChild(container)
  },
  detach: (container) => {
    document.body.removeChild(container)
  }
})
