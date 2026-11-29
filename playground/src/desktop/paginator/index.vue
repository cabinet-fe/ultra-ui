<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model:page-number / v-model:page-size 双向绑定</h3>
      <u-paginator
        v-model:page-number="page"
        v-model:page-size="pageSize"
        :page-size-options="pageSizeOptions"
        :total="256"
      />
      <p class="tip">
        第 {{ page }} 页，每页 {{ pageSize }} 条；页码窗口最多 5 个，按 total 算总页数。
      </p>
    </section>

    <section>
      <h3>simple · 隐藏整个页码区，只留总数、条数选择与跳转</h3>
      <u-paginator
        v-model:page-number="simplePage"
        v-model:page-size="simpleSize"
        :page-size-options="pageSizeOptions"
        simple
        :total="256"
      />
    </section>

    <section>
      <h3>size="small" · 紧凑尺寸，page-size-options 换一套档位</h3>
      <u-paginator
        v-model:page-number="smallPage"
        v-model:page-size="smallSize"
        size="small"
        :page-size-options="[20, 50, 100]"
        :total="1000"
      />
      <p class="tip">page-size 必须落在 page-size-options 里；切换每页条数时页码会被重置为 1。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UPaginator } from '@veltra/desktop'
import { shallowRef } from 'vue'

const pageSizeOptions = [10, 20, 50]

const page = shallowRef(3)
const pageSize = shallowRef(10)
const simplePage = shallowRef(1)
const simpleSize = shallowRef(10)
const smallPage = shallowRef(1)
const smallSize = shallowRef(20)
</script>
