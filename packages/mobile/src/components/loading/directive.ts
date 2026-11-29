import { createVLoading } from '@veltra/ui-shared/loading/directive.js'

import { bem } from '../../shared/bem'
import Loading from './loading.vue'

export const vLoading = createVLoading(bem, Loading)
