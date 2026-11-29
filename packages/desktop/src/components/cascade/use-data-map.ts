import { o } from '@cat-kit/core'
import { indexCascadeNodes } from '@veltra/ui-shared/cascade/logic.js'
import { fieldKey } from '@veltra/utils'
import { shallowRef, watchEffect, type ComputedRef, type ShallowRef } from 'vue'

import type { CascadeNode, CascadeProps } from '../../types'

interface DataMapOptions {
  props: CascadeProps
  forest: ComputedRef<{ dfs: (visit: (node: CascadeNode) => void) => void }>
}

interface UseDataMapReturned {
  dataMap: ShallowRef<Map<string, CascadeNode>>
}

export function useDataMap(options: DataMapOptions): UseDataMapReturned {
  const { props, forest } = options
  const dataMap = shallowRef(new Map<string, CascadeNode>())

  watchEffect(() => {
    const valueKey = fieldKey(props.valueKey, 'value')
    dataMap.value = indexCascadeNodes(forest.value, (data) => o(data).get(valueKey))
  })

  return { dataMap }
}
