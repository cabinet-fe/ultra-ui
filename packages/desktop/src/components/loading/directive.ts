import { createVLoading } from '@veltra/ui-shared/loading/directive.js'
import { bem } from '@veltra/utils'

import Loading from './loading.vue'

export const vLoading = createVLoading(bem, Loading)
