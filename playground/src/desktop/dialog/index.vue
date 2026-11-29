<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 控制显隐，footer 放操作按钮</h3>
      <u-button type="primary" @click="basic = true">打开对话框</u-button>
      <u-dialog v-model="basic" title="编辑资料" style="width: 420px">
        <p>内容放在默认插槽，标题由 title 或 #header 提供。</p>
        <template #footer="{ close }">
          <u-button text @click="close">取消</u-button>
          <u-button type="primary" @click="close">保存</u-button>
        </template>
      </u-dialog>
      <p class="tip">
        footer 插槽作用域带 close()；不写 style 时宽度由内容撑开，高度上限 90vh、超出在 body
        内滚动。
      </p>
    </section>

    <section>
      <h3>表单场景 · 弹框 + UForm：双列栅格、必填校验、提交 loading</h3>
      <u-button type="primary" @click="openForm">新建项目</u-button>
      <u-dialog
        v-model="formOpen"
        title="新建项目"
        style="width: 640px"
        :close-on-esc="!submitting"
      >
        <u-form ref="formRef" :model="form" :cols="2" label-position="top">
          <u-input
            label="项目名称"
            field="name"
            span="full"
            placeholder="例如：新一代经营数据看板"
            :rules="{
              required: true,
              minLen: [2, '至少 2 个字符'],
              maxLen: [30, '不超过 30 个字符']
            }"
          />
          <u-input
            label="项目标识"
            field="key"
            placeholder="小写字母、数字与连字符"
            tips="作为仓库名与接口路径，创建后不可修改"
            :rules="{ required: true, match: [/^[a-z][a-z0-9-]{2,19}$/, '3~20 位，需字母开头'] }"
          />
          <u-select label="负责人" field="owner" :options="owners" :rules="{ required: true }" />
          <u-number-input
            label="项目预算"
            field="budget"
            currency
            :min="0"
            :step="5000"
            :rules="{ required: true }"
          />
          <u-chip-group label="优先级" field="priority" :items="priorities" />
          <u-date-range-picker
            label="项目周期"
            field="period"
            span="full"
            :placeholder="['开始日期', '结束日期']"
            :rules="{ required: true }"
          />
          <u-multi-select
            label="协作成员"
            field="members"
            :options="owners"
            filterable
            placeholder="从成员中选择"
          />
          <u-switch label="日报自动归档" field="autoArchive" active-text="开" inactive-text="关" />
          <u-textarea
            label="项目说明"
            field="desc"
            span="full"
            :rows="3"
            :maxlength="200"
            show-count
            placeholder="填写项目目标、范围与验收标准…"
          />
        </u-form>
        <template #footer="{ close }">
          <u-button text :disabled="submitting" @click="close">取消</u-button>
          <u-button type="primary" :loading="submitting" @click="submit(close)">
            创建项目
          </u-button>
        </template>
      </u-dialog>
      <p class="tip">
        field 绑定 model 字段，label / rules 交给 UForm 接管；validate()
        未通过时自动滚动到第一条错误。
      </p>
    </section>

    <section>
      <h3>长内容 · 内容超出 90vh 时 body 内自动出现滚动条</h3>
      <u-button @click="longOpen = true">查看服务条款</u-button>
      <u-dialog v-model="longOpen" title="Ultra UI 服务条款" style="width: 560px">
        <div class="demo-dialog-doc">
          <h4>{{ docTitle }}</h4>
          <p v-for="(paragraph, i) of docParagraphs" :key="i">{{ paragraph }}</p>
        </div>
        <template #footer="{ close }">
          <u-button text @click="close">关闭</u-button>
          <u-button type="primary" @click="close">我已知悉</u-button>
        </template>
      </u-dialog>
      <p class="tip">
        弹框高度上限 90vh，标题栏与底栏常驻，只有 body 滚动；不传高度也能自动撑到上限。
      </p>
    </section>

    <section>
      <h3>modal=false · 非模态 · 无遮罩、点空白不关闭、可拖标题栏移动</h3>
      <u-button @click="modal = true">打开非模态</u-button>
      <u-dialog v-model="modal" :modal="false" title="非模态对话框">
        <p>点击对话框自身会提升 z-index。</p>
      </u-dialog>
    </section>

    <section>
      <h3>trigger 插槽 · 触发元素交给组件，不必自己维护 v-model</h3>
      <u-dialog v-model="custom" title="确认删除" style="width: 420px">
        <template #trigger>
          <u-button type="danger" plain>删除该项</u-button>
        </template>
        <p>trigger 插槽里的元素点击即切换显隐。</p>
        <template #footer="{ close }">
          <u-button text @click="close">再想想</u-button>
          <u-button type="danger" @click="close">删除</u-button>
        </template>
      </u-dialog>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FormExposed } from '@veltra/desktop'
import {
  UButton,
  UChipGroup,
  UDateRangePicker,
  UDialog,
  UForm,
  UInput,
  UMultiSelect,
  UNumberInput,
  USelect,
  USwitch,
  UTextarea,
  message
} from '@veltra/desktop'
import { reactive, shallowRef, useTemplateRef } from 'vue'

const basic = shallowRef(false)
const formOpen = shallowRef(false)
const longOpen = shallowRef(false)
const modal = shallowRef(false)
const custom = shallowRef(false)

const formRef = useTemplateRef<FormExposed>('formRef')
const submitting = shallowRef(false)

const owners = [
  { label: '张三 · 产品', value: 'zhangsan' },
  { label: '李四 · 前端', value: 'lisi' },
  { label: '王五 · 后端', value: 'wangwu' },
  { label: '赵六 · 设计', value: 'zhaoliu' }
]

const priorities = [
  { label: 'P0 紧急', value: 'p0' },
  { label: 'P1 高', value: 'p1' },
  { label: 'P2 中', value: 'p2' },
  { label: 'P3 低', value: 'p3' }
]

/** 长内容示例：真实条例文案，撑出远超 90vh 的正文，用于演示 body 内滚动 */
const docTitle = '第一条　服务内容与适用范围'
const docParagraphs = [
  '本条款由 Ultra UI 提供方（以下称“服务方”）与使用 Ultra UI 组件库及配套文档、示例代码、构建工具的自然人或组织（以下称“使用方”）共同订立，适用于使用方通过任意渠道获取、安装、引用或分发本组件的全部行为。',
  '服务方通过开源仓库、包管理器与在线文档站点提供桌面端与移动端组件、样式变量、图标资源与工程脚手架。使用方在项目 package.json、构建配置或源代码中引用上述任意产物，即视为已完整阅读并同意本条款。',
  '组件库按“现状”提供，服务方不对特定业务场景下的适销性、不侵权性或特定用途适用性作出明示或默示保证。使用方应在集成前自行完成兼容性、安全性与性能验证，并对上线后的实际运行结果负责。',
  '使用方不得移除源码中保留的版权声明与许可标识，不得以服务方名义对外发布修改版本，也不得将本组件库整体或实质性部分作为自有商业产品单独销售。基于本组件库构建的业务系统不受此限制。',
  '服务方可能在不预先通知的情况下调整组件 API、样式变量命名或默认取值。涉及破坏性变更时，服务方会在变更日志中标注并在主版本号升级时集中发布，使用方应自行锁定依赖版本并评估升级影响。',
  '使用方在集成过程中向服务方提交的问题描述、复现仓库与截图，视为授权服务方在问题跟踪、回归测试与文档完善中使用；涉及商业机密的材料，使用方应在提交前自行脱敏。',
  '服务方对因使用或无法使用本组件库导致的利润损失、业务中断、数据损坏或第三方索赔不承担赔偿责任，无论该等损害是否可预见。使用方通过自行备份与灰度发布控制风险的义务不因本条款而免除。',
  '本条款未尽事宜，适用服务方开源仓库中随版本发布的许可证正文。许可证正文与本条款存在冲突时，以许可证正文为准。服务方对本条款拥有最终解释权。',
  '使用方在业务系统中集成组件库时，应自行评估无障碍访问、键盘操作、屏幕阅读器播报等合规要求。服务方已按通用实践提供语义化标记与焦点管理，但不保证满足各地区无障碍法规的全部条款。',
  '使用方通过包管理器镜像、私有 npm 仓库或内网制品库分发的组件副本，由使用方自行负责镜像内容的完整性与版本一致性。服务方仅对所发布原始产物的内容负责。',
  '服务方在文档站点提供的示例代码可直接复制到业务项目中使用，无需额外授权。示例中引用的第三方字体、图标或图片资源，使用方应自行确认其许可范围。',
  '使用方在反馈问题时提供的性能数据、日志片段与浏览器版本信息，服务方仅用于缺陷定位与环境复现，不会用于任何形式的商业分析或对外披露。',
  '本条款自使用方首次引用组件库之日起生效，持续至使用方从项目中完全移除全部相关依赖及产物为止。条款终止不影响终止前已产生的权利义务。'
]

function createEmptyForm() {
  return {
    name: '',
    key: '',
    owner: '',
    budget: undefined as number | undefined,
    period: undefined as [string, string] | undefined,
    priority: 'p2',
    members: [] as string[],
    autoArchive: true,
    desc: ''
  }
}

const form = reactive(createEmptyForm())
function openForm() {
  Object.assign(form, createEmptyForm())
  formOpen.value = true
}

async function submit(close: () => void) {
  const valid = await formRef.value?.validate()
  if (!valid) return

  submitting.value = true
  // 模拟接口耗时：按钮 loading 期间禁用取消与 Esc
  await new Promise((resolve) => setTimeout(resolve, 800))
  submitting.value = false

  message.success(`项目「${form.name}」已创建`)
  close()
}
</script>

<style lang="scss">
/* 长内容示例里的文档排版：只为本演示页的条款文案服务 */
.demo-dialog-doc {
  font-size: 13px;
  line-height: 1.8;
  color: var(--u-text-color-main);

  > h4 {
    margin: 0 0 12px;
    font-size: 14px;
    font-weight: 600;
    color: var(--u-text-color-title);
  }

  > p {
    margin: 0 0 12px;
    text-align: justify;
  }
}
</style>
