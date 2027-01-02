import { createMessageController } from '@veltra/ui-shared'

import { bem } from '../../shared/bem'
import type { Message, MessageOptions } from '../../types/message'
import { getOverlayContainer } from '../_internal/overlay-container'
import UMessageBox from './message-box.vue'

const cls = bem('message')

export const message: Message = createMessageController<MessageOptions>({
  boxComponent: UMessageBox,
  containerClass: cls.e('container'),
  getMountTarget: getOverlayContainer
})
