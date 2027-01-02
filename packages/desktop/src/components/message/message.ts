import { createMessageController } from '@veltra/ui-shared'
import { bem } from '@veltra/utils'

import type { Message, MessageOptions } from '../../types'
import UMessageBox from './message-box.vue'

const cls = bem('message')

export const message: Message = createMessageController<MessageOptions>({
  boxComponent: UMessageBox,
  containerClass: cls.e('container')
})
