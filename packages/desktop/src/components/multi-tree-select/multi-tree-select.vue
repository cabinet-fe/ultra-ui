<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      :class="[cls.b, cls.m(size), bem.is('disabled', disabled), bem.is('focus', dropdownVisible)]"
      trigger="click"
      :content-class="[cls.e('panel'), cls.em('panel', size), contentClass]"
      :content-style="contentStyle"
      :disabled="disabled"
      @mouseenter="hovered = true"
      @mouseleave="hovered = false"
      ref="dropdownRef"
      :min-width="minWidth"
      :width="width"
      @update:visible="handleDropdownVisible"
    >
      <template #trigger>
        <span :class="cls.e('placeholder')" v-if="!filterable && !tags.length">
          {{ placeholder }}
        </span>

        <div v-if="tags.length || filterable" :class="cls.e('tags')">
          <u-tag
            v-for="tag in visibleTags"
            :key="tag[valueKey]"
            :closable="!disabled"
            @close="handleRemove(tag[valueKey])"
          >
            {{ renderNodeLabel(tag) }}
          </u-tag>
          <u-tag v-if="hiddenCount > 0">+{{ hiddenCount }}</u-tag>

          <input
            v-if="filterable"
            ref="inputRef"
            :class="cls.e('input')"
            v-model="qs"
            :placeholder="tags.length ? '' : placeholder"
            :disabled="disabled"
            @click.stop="handleInputClick"
            @input="handleInput"
          />
        </div>
        <u-icon v-if="showClear" :class="cls.e('clear')" @click.stop="handleClear">
          <Close />
        </u-icon>

        <u-icon :class="cls.e(`arrow`)" v-else-if="!readonly">
          <ArrowDown />
        </u-icon>
      </template>
      <template #content>
        <div :class="[cls.e('content-header'), cls.m(size)]">
          <u-checkbox
            :model-value="allChecked"
            :indeterminate="indeterminate"
            @update:model-value="handleCheckAll"
            :readonly="readonly"
          >
            全选
          </u-checkbox>

          <u-button size="small" text type="primary" @click="handleToggleExpandAll">
            {{ allExpanded ? '收起全部' : '展开全部' }}
          </u-button>
        </div>
        <div v-if="remoteLoading" :class="cls.e('loading')">
          <ULoading type="dual-ring" />
        </div>
        <u-tree
          v-else
          v-bind="treeProps"
          v-model:checked="model"
          @update:checked="handleCheck"
          ref="treeRef"
          :class="cls.e('content-tree')"
          checkable
          :data="treeData"
          :slots="slots"
          scroll-to-view
        ></u-tree>
      </template>
    </u-dropdown>

    <div v-else-if="model.length" :class="[cls.m(size), cls.e('readonly-tags')]">
      <div :class="cls.e('tags')">
        <ReadonlyTags :labels="getLabels(model)" :limit="readonlyVisibilityLimit" />
      </div>
    </div>

    <template v-else>
      {{ FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      <ReadonlyTags :labels="getLabels(value)" :limit="readonlyVisibilityLimit" />
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { debounce, dfs, o } from '@cat-kit/core'
import { useFormControl } from '@veltra/compositions'
import { ArrowDown, Close } from '@veltra/icons/normal'
import { bem, fieldKey, FORM_EMPTY_CONTENT, renderLabelTemplate } from '@veltra/utils'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'

import type { MultiTreeSelectProps, MultiTreeSelectEmits, TreeExposed, TreeNode } from '../../types'
import type { DropdownExposed } from '../../types'
import { ReadonlyTags } from '../_internal/readonly-tags'
import { UButton } from '../button'
import { UCheckbox } from '../checkbox'
import { UDropdown } from '../dropdown'
import { UIcon } from '../icon'
import { ULoading } from '../loading'
import { UTag } from '../tag'
import { UTree } from '../tree'
import type { TreeSlotsScope } from '../tree/di'
import { createTreeForest } from '../tree/forest'

defineOptions({ name: 'UMultiTreeSelect', inheritAttrs: false })

const cls = bem('multi-tree-select')

const props = withDefaults(defineProps<MultiTreeSelectProps>(), {
  labelKey: 'label',
  valueKey: 'value',
  placeholder: '请选择',
  expandAll: false,
  clearable: true,
  disabled: undefined,
  readonly: undefined,
  filterable: false,
  visibilityLimit: 3,
  minWidth: '280px',
  checkStrictly: false,
  checkOnClickNode: true
})

const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

/** 节点展示文案：labelTemplate 渲染结果优先，未配置模板或引用字段缺失时回退 labelKey 取值 */
function renderNodeLabel(data: Record<string, any> | undefined | null) {
  if (!data) return undefined
  return renderLabelTemplate(props.labelTemplate, data) ?? o(data).get(labelKey.value)
}

const treeProps = computed(() => {
  return o(props as Record<string, any>).omit([
    'tips',
    'field',
    'placeholder',
    'disabled',
    'label',
    'labelWidth',
    'labelPosition',
    'rules',
    'span',
    'readonly',
    'modelValue',
    'data',
    'contentClass',
    'contentStyle',
    'minWidth',
    'width'
  ])
})

const emitEvent = defineEmits<MultiTreeSelectEmits>()
const localModel = defineModel<(string | number)[]>({ default: () => [] })
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const slots = defineSlots<{ default?: (props: TreeSlotsScope) => any }>()

const filterable = computed(() => props.filterable || typeof props.data === 'function')

const qs = shallowRef('')

const treeRef = shallowRef<TreeExposed>()

const remoteData = shallowRef<Record<string, any>[]>()

const treeData = computed(() => (typeof props.data === 'function' ? remoteData.value : props.data))

const remoteLoading = shallowRef(false)
/** 远程请求序号；响应返回时序号不一致说明已有更新的请求，结果作废 */
let remoteSeq = 0

const debouncedRemoteSearch = debounce(
  async (
    query: string,
    dataFn: (qs: string) => Promise<Record<string, any>[]> | Record<string, any>[]
  ) => {
    const seq = ++remoteSeq
    remoteLoading.value = true
    try {
      const data = await dataFn(query)
      // 响应到达时查询词可能已变化或已有更新的请求，过期结果直接丢弃
      if (seq !== remoteSeq || query !== qs.value) return
      remoteData.value = data ?? []
      // 搜索结果展示完整命中路径，与本地过滤自动展开祖先的行为对齐
      if (query) nextTick(() => treeRef.value?.expandAll())
    } finally {
      if (seq === remoteSeq) remoteLoading.value = false
    }
  },
  200
)

watch(
  [qs, () => props.data],
  ([query, data]) => {
    if (typeof data === 'function') {
      debouncedRemoteSearch(query, data)
      return
    }
    treeRef.value?.filter(query)
  },
  { immediate: true }
)

/**
 * 渲染了复选框的节点 value 集合。
 * @description 与 UTree 内部同源（共用 `createTreeForest`）：`showCheckbox` 返回 false 的节点
 * 不在集合内。未配置 `showCheckbox` 时为 undefined，完全跳过过滤以保持原有行为。
 * 面板为懒渲染（挂载前 treeRef 为空），因此按数据单独构建一次，供头部计数与标签回显使用。
 */
const checkableValues = computed<Set<string | number> | undefined>(() => {
  const { showCheckbox } = props
  if (!showCheckbox) return undefined

  const values = new Set<string | number>()
  createTreeForest({
    data: treeData.value as Record<string, any>[],
    childrenKey: props.childrenKey,
    valueKey: props.valueKey,
    labelKey: props.labelKey,
    disabledNode: props.disabledNode,
    showCheckbox
  }).dfs((node) => {
    const tn = node as unknown as TreeNode
    if (tn.showCheckbox) values.add(tn.key)
  })
  return values
})

/** 模型中的有效选中值：配了 showCheckbox 时剔除隐藏复选框的节点 */
const effectiveModel = computed<(string | number)[]>(() => {
  const values = checkableValues.value
  return values ? model.value.filter((v) => values.has(v)) : model.value
})

const hovered = shallowRef(false)

const tags = shallowRef<Record<string, any>[]>([])

const showClear = computed(() => {
  return props.clearable && model.value?.length && hovered.value && !disabled.value
})

const dropdownRef = shallowRef<DropdownExposed>()

let changedByEvent = false

function markEvent() {
  changedByEvent = true
  nextTick(() => {
    changedByEvent = false
  })
}

const allChecked = computed(() => {
  const values = checkableValues.value
  if (values) return values.size > 0 && effectiveModel.value.length === values.size
  return model.value?.length === treeRef.value?.forest.size
})

const indeterminate = computed(() => {
  return effectiveModel.value.length > 0 && !allChecked.value
})

const handleCheckAll = (checked: boolean) => {
  treeRef.value?.checkAll(checked)

  dropdownRef.value?.updateDropdown()
}

const handleCheck = (checked: (string | number)[], checkedData: Record<string, any>[]) => {
  markEvent()
  tags.value = checkedData
  emit('change', checkedData!)

  dropdownRef.value?.updateDropdown()
}

const handleRemove = (value: string | number) => {
  markEvent()
  tags.value = tags.value.filter((tag) => tag[valueKey.value] !== value)
  model.value = model.value.filter((v) => v !== value)
  emit('change', tags.value)
}

const handleClear = () => {
  markEvent()
  tags.value = []
  model.value = []
  emit('clear')
}

const keyDicts = shallowRef(new Map<string | number, Record<string, any>>())

watch(
  treeData,
  (data) => {
    if (!data?.length) {
      keyDicts.value = new Map()
    } else {
      const newDict = new Map()
      data.forEach((item) => {
        dfs(
          item,
          (v) => {
            newDict.set(v[valueKey.value], v)
          },
          props.childrenKey
        )
      })
      keyDicts.value = newDict
    }
  },
  { immediate: true }
)

watch(
  [keyDicts, model, checkableValues],
  ([keyDicts, model]) => {
    if (changedByEvent) return

    if (!keyDicts.size || !model?.length) {
      tags.value = []
      return
    }

    // 隐藏了复选框的节点不作为已选标签回显
    tags.value = effectiveModel.value.filter((v) => keyDicts.has(v)).map((v) => keyDicts.get(v)!)
  },
  { immediate: true }
)

const allExpanded = shallowRef(props.expandAll)
function handleToggleExpandAll() {
  allExpanded.value = !allExpanded.value
  allExpanded.value ? treeRef.value?.expandAll() : treeRef.value?.collapseAll()
}

watch(treeRef, (treeRef) => {
  if (!treeRef) {
    allExpanded.value = props.expandAll
  }
})

const limit = () => {
  let { visibilityLimit } = props

  if (visibilityLimit < 0) {
    visibilityLimit = 0
  }
  if (disabled.value || readonly.value) {
    visibilityLimit = model.value?.length ?? 0
  }
  return visibilityLimit
}

const visibleTags = computed(() => {
  if (tags.value.length > limit()) {
    return tags.value.slice(0, limit())
  }
  return tags.value
})

const hiddenCount = computed(() => {
  if (tags.value.length > limit()) {
    return tags.value.length - limit()
  }
  return 0
})

function getLabels(values: (string | number)[]) {
  const dict = keyDicts.value
  const checkable = checkableValues.value
  return values
    .filter((value) => !checkable || checkable.has(value) || !dict.has(value))
    .map((value) => String(renderNodeLabel(dict.get(value)) ?? value))
}

const dropdownVisible = shallowRef(false)

const inputRef = useTemplateRef<HTMLInputElement>('inputRef')

const handleDropdownVisible = (visible: boolean) => {
  dropdownVisible.value = visible
  if (!visible) {
    qs.value = ''
  }
}

/**
 * 拦截输入区域的点击（@click.stop）：阻止 dropdown 的 trigger 开合切换，
 * 保持面板展开以不中断输入。
 */
const handleInputClick = () => {
  if (!dropdownVisible.value) dropdownRef.value?.open()
}

/**
 * 键入过滤词时确保面板展开。不监听 focus：模态弹框打开时会把焦点移入面板内
 * 第一个可聚焦元素（正是本输入框），监听 focus 会让下拉随弹框打开而自动展开。
 * 面板为懒渲染，展开后需补一次过滤，否则首字符的过滤条件会丢失。
 */
const handleInput = () => {
  if (dropdownVisible.value) return
  dropdownRef.value?.open()
  if (qs.value && typeof props.data !== 'function') {
    nextTick(() => treeRef.value?.filter(qs.value))
  }
}
</script>
