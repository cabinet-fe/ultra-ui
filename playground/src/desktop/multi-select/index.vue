<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 是选中值数组</h3>
      <u-multi-select v-model="courses" :options="options" style="width: 320px" />
      <p class="tip">默认带全选与已选计数；标签超过 visibility-limit（默认 3）折成 +N。</p>
    </section>

    <section>
      <h3>filterable / creatable · 搜索过滤，并允许回车创建新选项</h3>
      <u-multi-select v-model="tags" :options="options" filterable creatable style="width: 320px" />
      <p class="tip">creatable 会自动开启过滤；新建项的 value 就是输入的文本。</p>
    </section>

    <section>
      <h3>max · 限制最多可选个数，达到上限后其余选项置灰</h3>
      <u-multi-select v-model="skills" :options="options" :max="2" style="width: 320px" />
    </section>

    <section>
      <h3>labelTemplate · 下拉与标签统一按模板展示（可检索编码）</h3>
      <u-multi-select
        v-model="staff"
        :options="staffOptions"
        label-template="{label}（{code}）"
        filterable
        style="width: 320px"
      />
      <p class="tip">模板引用的字段缺失时整体回退 label；value 仍取 value-key。</p>
    </section>

    <section>
      <h3>readonly / readonlyVisibilityLimit · 只读折叠，悬停 +N 查看全部</h3>
      <u-multi-select
        :model-value="readonlyCourses"
        :options="options"
        readonly
        :readonly-visibility-limit="2"
        style="width: 320px"
      />
      <p class="tip">
        只读态默认展示全部标签；设置 readonly-visibility-limit 后超出部分折叠为 +N。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UMultiSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const options = [
  { label: '语文', value: 'chinese' },
  { label: '数学', value: 'math' },
  { label: '英语', value: 'english' },
  { label: '物理', value: 'physics' },
  { label: '化学', value: 'chemistry' },
  { label: '生物', value: 'biology' }
]

const staffOptions = [
  { label: '张三', value: 'u1', code: 'EMP001' },
  { label: '李四', value: 'u2', code: 'EMP002' },
  { label: '王五', value: 'u3', code: 'EMP003' }
]

const courses = shallowRef<string[]>(['math'])
const tags = shallowRef<string[]>([])
const skills = shallowRef<string[]>(['chinese'])
const staff = shallowRef<string[]>(['u2'])
const readonlyCourses = shallowRef<string[]>(['chinese', 'math', 'english', 'physics'])
</script>
