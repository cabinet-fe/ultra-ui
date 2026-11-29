import { createMessage } from '@veltra/ui-shared/message/create-message.js'

import { bem } from '../../shared/bem'
import type { Message, MessageProps } from '../../types/message'
import { getOverlayContainer } from '../_internal/overlay-container'
import UMessageBox from './message-box.vue'

const cls = bem('message')

export const message: Message = createMessage<MessageProps>({
  containerClass: cls.e('container'),
  Box: UMessageBox,
  mount: (container) => {
    getOverlayContainer().appendChild(container)
  },
  detach: (container) => {
    container.remove()
  },
  reusable: (container) => container.isConnected
})
