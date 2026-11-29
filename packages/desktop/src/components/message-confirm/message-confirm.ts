import { createMessageConfirm } from '@veltra/ui-shared/message-confirm/create-message-confirm.js'
import { bem } from '@veltra/utils'

import type { MessageConfirm, MessageConfirmProps } from '../../types'
import UMessageConfirmBox from './message-confirm-box.vue'

const cls = bem('message-confirm')

export const messageConfirm: MessageConfirm = createMessageConfirm<MessageConfirmProps>({
  containerClass: cls.e('container'),
  Box: UMessageConfirmBox,
  mount: (container) => {
    document.body.appendChild(container)
  },
  detach: (container) => {
    document.body.removeChild(container)
  }
})
