import { createMessageConfirm } from '@veltra/ui-shared/message-confirm/create-message-confirm.js'

import { bem } from '../../shared/bem'
import { useScrollLock } from '../../shared/use-scroll-lock'
import type { MessageConfirm, MessageConfirmProps } from '../../types/message-confirm'
import { getOverlayContainer } from '../_internal/overlay-container'
import UMessageConfirmBox from './message-confirm-box.vue'

const cls = bem('message-confirm')
const { lock, unlock } = useScrollLock()

export const messageConfirm: MessageConfirm = createMessageConfirm<MessageConfirmProps>({
  containerClass: cls.e('container'),
  Box: UMessageConfirmBox,
  mount: (container) => {
    getOverlayContainer().appendChild(container)
  },
  detach: (container) => {
    container.remove()
  },
  reusable: (container) => container.isConnected,
  onFirstOpen: lock,
  onLastClosed: unlock
})
