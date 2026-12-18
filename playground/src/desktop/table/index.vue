<template>
  <div class="demo">
    <section>
      <h3>多列横向滚动 · 固定列 + 多选 + 序号 + 合计行 + 操作列</h3>
      <div class="row" style="margin-bottom: 8px">
        <u-button size="small" @click="tableRef?.clearChecked()">清空勾选</u-button>
        <u-button size="small" @click="resetEmployees">重置数据</u-button>
        <span class="hint">已勾选 {{ checked.length }} 行</span>
      </div>
      <u-table
        ref="tableRef"
        row-key="id"
        checkable
        show-index
        border
        text-ellipsis
        highlight-current
        v-model:checked="checked"
        :columns="employeeColumns"
        :data="employees"
      >
        <template #column:status="{ rowData }">
          <u-tag :type="employeeStatusMap[rowData.status]?.type ?? 'info'" size="small">
            {{ employeeStatusMap[rowData.status]?.label ?? rowData.status }}
          </u-tag>
        </template>
        <template #column:action="{ rowData }">
          <u-action type="danger" need-confirm @run="removeEmployee(rowData.id)">删除</u-action>
        </template>
      </u-table>
      <p class="tip">
        多选回显依赖 row-key；summary: true
        的列会在表脚自动累加当前数据；文本省略仅对被截断的纯文本弹出提示，按钮/标签/图形自动忽略，并支持列级
        textEllipsis。
      </p>
    </section>

    <section>
      <h3>大数据量 · 虚拟滚动 + 双向滚动</h3>
      <div class="row" style="margin-bottom: 8px">
        <u-button
          v-for="size of bigSizes"
          :key="size"
          size="small"
          :type="bigSize === size ? 'primary' : undefined"
          @click="loadBigOrders(size)"
        >
          {{ size }} 条
        </u-button>
        <span class="hint">
          {{ bigSize }} 条 · 虚拟滚动{{ bigSize > 80 ? '已开启' : '未开启' }} · 生成耗时
          {{ bigCost }} ms · 已勾选 {{ bigChecked.length }} 行
        </span>
      </div>
      <u-table
        row-key="id"
        show-index
        checkable
        border
        text-ellipsis
        v-model:checked="bigChecked"
        style="height: 420px"
        :columns="bigColumns"
        :data="bigData"
      >
        <template #column:status="{ rowData }">
          <u-tag :type="orderStatusMap[rowData.status]?.type ?? 'info'" size="small">
            {{ orderStatusMap[rowData.status]?.label ?? rowData.status }}
          </u-tag>
        </template>
      </u-table>
      <p class="tip">
        超过 80 行自动开启虚拟滚动，需固定高度才能计算可视窗口；切换量级会清空勾选。
      </p>
    </section>

    <section>
      <h3>多级表头 · 分组列 + 固定列</h3>
      <u-table border :columns="storeColumns" :data="storeData" />
      <p class="tip">带 children 的分组列不支持 fixed，固定列只对非嵌套的顶级列生效。</p>
    </section>

    <section>
      <h3>树形表格 · tree + default-expand-all</h3>
      <u-table
        tree
        default-expand-all
        row-key="id"
        border
        :columns="treeColumns"
        :data="treeData"
      />
      <p class="tip">子节点取 children，展开按钮挂在首列，首列宽度会自动增加 60px。</p>
    </section>

    <section>
      <h3>展开行与列级文本省略 · expandable + textEllipsis</h3>
      <u-table expandable border row-key="id" :columns="taskColumns" :data="tasks">
        <template #row:expand="{ rowData }">
          <div class="stack">
            <span>{{ rowData.detail }}</span>
            <span class="hint"
              >负责人：{{ rowData.owner }} · 创建时间：{{ rowData.createdAt }}</span
            >
          </div>
        </template>
      </u-table>
      <p class="tip">
        展开按钮自动挂到首列；仅在 detail 列配置 textEllipsis: true
        时才会对截断的纯文本弹出完整提示，按钮/标签/图形自动忽略。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TableExposed } from '@veltra/desktop'
import { UAction, UButton, UTable, UTag, defineTableColumns } from '@veltra/desktop'
import { shallowRef, useTemplateRef } from 'vue'

const employeeStatusMap: Record<string, { label: string; type: 'success' | 'warning' | 'danger' }> =
  {
    active: { label: '在职', type: 'success' },
    probation: { label: '试用期', type: 'warning' },
    leave: { label: '待离职', type: 'danger' }
  }

const employeeSeed = [
  {
    id: 1,
    code: 'E1001',
    name: '林知夏',
    dept: '产品研发部',
    position: '前端工程师',
    level: 'P6',
    status: 'active',
    city: '上海',
    hireDate: '2023-04-12',
    phone: '13800138001',
    email: 'linzhixia@veltra.cn',
    baseSalary: 24000,
    bonus: 4200,
    remark:
      '负责组件库基础组件与设计令牌体系建设，长期关注可访问性与渲染性能，主导过两轮大型表格性能优化。'
  },
  {
    id: 2,
    code: 'E1002',
    name: '陈默',
    dept: '基础架构部',
    position: '后端工程师',
    level: 'P7',
    status: 'active',
    city: '杭州',
    hireDate: '2021-09-01',
    phone: '13800138002',
    email: 'chenmo@veltra.cn',
    baseSalary: 28000,
    bonus: 5600,
    remark: '负责网关与权限中心。'
  },
  {
    id: 3,
    code: 'E1003',
    name: '周予安',
    dept: '数据智能部',
    position: '数据工程师',
    level: 'P6',
    status: 'probation',
    city: '北京',
    hireDate: '2026-06-15',
    phone: '13800138003',
    email: 'zhouyuan@veltra.cn',
    baseSalary: 22000,
    bonus: 1800,
    remark: '试用期参与离线数仓迁移与指标口径治理。'
  },
  {
    id: 4,
    code: 'E1004',
    name: '沈嘉禾',
    dept: '产品设计部',
    position: '交互设计师',
    level: 'P5',
    status: 'active',
    city: '深圳',
    hireDate: '2024-03-18',
    phone: '13800138004',
    email: 'shenjiahe@veltra.cn',
    baseSalary: 19000,
    bonus: 3200,
    remark: '负责桌面端设计规范。'
  },
  {
    id: 5,
    code: 'E1005',
    name: '许清远',
    dept: '质量保障部',
    position: '测试工程师',
    level: 'P5',
    status: 'active',
    city: '成都',
    hireDate: '2022-11-07',
    phone: '13800138005',
    email: 'xuqingyuan@veltra.cn',
    baseSalary: 18000,
    bonus: 2600,
    remark: '维护自动化回归与发布卡点。'
  },
  {
    id: 6,
    code: 'E1006',
    name: '苏晚晴',
    dept: '产品研发部',
    position: '产品经理',
    level: 'P7',
    status: 'leave',
    city: '上海',
    hireDate: '2020-07-20',
    phone: '13800138006',
    email: 'suwanqing@veltra.cn',
    baseSalary: 26000,
    bonus: 4800,
    remark: '已提交离职申请，月底完成需求交接。'
  },
  {
    id: 7,
    code: 'E1007',
    name: '顾言',
    dept: '基础架构部',
    position: '运维工程师',
    level: 'P6',
    status: 'active',
    city: '杭州',
    hireDate: '2023-08-09',
    phone: '13800138007',
    email: 'guyan@veltra.cn',
    baseSalary: 23000,
    bonus: 3900,
    remark: '负责容器集群与监控告警。'
  },
  {
    id: 8,
    code: 'E1008',
    name: '唐梨',
    dept: '数据智能部',
    position: '算法工程师',
    level: 'P7',
    status: 'probation',
    city: '北京',
    hireDate: '2026-05-06',
    phone: '13800138008',
    email: 'tangli@veltra.cn',
    baseSalary: 29000,
    bonus: 2200,
    remark: '负责搜索排序模型迭代与离线评估。'
  },
  {
    id: 9,
    code: 'E1009',
    name: '江屿',
    dept: '产品设计部',
    position: '视觉设计师',
    level: 'P5',
    status: 'active',
    city: '深圳',
    hireDate: '2025-01-13',
    phone: '13800138009',
    email: 'jiangyu@veltra.cn',
    baseSalary: 17500,
    bonus: 2800,
    remark: '负责品牌视觉与图标资源。'
  }
]

const employees = shallowRef([...employeeSeed])
const checked = shallowRef<Record<string, any>[]>([])
const tableRef = useTemplateRef<TableExposed>('tableRef')

const employeeColumns = defineTableColumns([
  { key: 'code', name: '工号', width: 110, fixed: 'left' },
  { key: 'name', name: '姓名', width: 100, fixed: 'left' },
  { key: 'dept', name: '部门', width: 110 },
  { key: 'position', name: '岗位', width: 140 },
  { key: 'level', name: '职级', width: 90, align: 'center' },
  { key: 'status', name: '状态', width: 100, align: 'center' },
  { key: 'city', name: '城市', width: 100 },
  { key: 'hireDate', name: '入职日期', width: 120, align: 'center' },
  { key: 'phone', name: '手机号', width: 140 },
  { key: 'email', name: '邮箱', width: 200 },
  { key: 'baseSalary', name: '基本薪资', width: 120, align: 'right', summary: true },
  { key: 'bonus', name: '绩效奖金', width: 120, align: 'right', summary: true },
  { key: 'remark', name: '备注', width: 220 },
  { key: 'action', name: '操作', width: 120, align: 'center', fixed: 'right' }
])

function removeEmployee(id: number) {
  employees.value = employees.value.filter((row) => row.id !== id)
}

function resetEmployees() {
  employees.value = [...employeeSeed]
}

interface OrderRow {
  id: number
  orderNo: string
  customer: string
  region: string
  category: string
  product: string
  channel: string
  quantity: number
  unitPrice: number
  amount: number
  owner: string
  createdAt: string
  remark: string
  status: string
}

const bigSizes = [200, 1000, 5000, 10000]
const regions = ['华东', '华北', '华南', '西南', '华中']
const categories = ['办公设备', '数码配件', '家用电器', '企业耗材']
const products = ['27 寸 4K 显示器', '无线机械键盘', '降噪蓝牙耳机', '便携充电站', '千兆路由器']
const channels = ['官网商城', '企业直采', '线下门店', '渠道分销']
const owners = ['陈默', '林知夏', '周予安', '沈嘉禾', '许清远']
const orderStatuses = ['pending', 'shipped', 'done', 'canceled'] as const
const orderStatusMap: Record<
  string,
  { label: string; type: 'success' | 'warning' | 'info' | 'danger' }
> = {
  pending: { label: '待付款', type: 'warning' },
  shipped: { label: '已发货', type: 'info' },
  done: { label: '已完成', type: 'success' },
  canceled: { label: '已取消', type: 'danger' }
}

function pick<T>(list: readonly T[], index: number): T {
  return list[index % list.length]!
}

function createOrders(count: number): OrderRow[] {
  return Array.from({ length: count }, (_, i) => {
    const quantity = (i % 12) + 1
    const unitPrice = 99 + (i % 9) * 120
    return {
      id: i + 1,
      orderNo: `SO${20260000 + i + 1}`,
      customer: `客户-${String((i % 97) + 1).padStart(3, '0')}`,
      region: pick(regions, i),
      category: pick(categories, i),
      product: pick(products, i),
      channel: pick(channels, i),
      quantity,
      unitPrice,
      amount: quantity * unitPrice,
      owner: pick(owners, i),
      createdAt: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')} ${String(i % 24).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
      remark:
        i % 3 === 0
          ? '客户要求加急配送，出库前需二次核对收货地址与发票信息。'
          : '标准订单，无特殊配送要求。',
      status: pick(orderStatuses, i)
    }
  })
}

const bigData = shallowRef<OrderRow[]>([])
const bigChecked = shallowRef<Record<string, any>[]>([])
const bigSize = shallowRef(1000)
const bigCost = shallowRef(0)

function loadBigOrders(count: number) {
  const start = performance.now()
  const rows = createOrders(count)
  bigData.value = rows
  bigSize.value = count
  bigChecked.value = []
  bigCost.value = Number((performance.now() - start).toFixed(2))
}

loadBigOrders(1000)

const bigColumns = defineTableColumns([
  { key: 'orderNo', name: '订单号', width: 140, fixed: 'left' },
  { key: 'customer', name: '客户名称', width: 120, fixed: 'left' },
  { key: 'region', name: '大区', width: 100 },
  { key: 'category', name: '品类', width: 120 },
  { key: 'product', name: '商品名称', width: 200 },
  { key: 'channel', name: '销售渠道', width: 110 },
  { key: 'quantity', name: '数量', width: 90, align: 'right' },
  { key: 'unitPrice', name: '单价', width: 100, align: 'right' },
  { key: 'amount', name: '总金额', width: 120, align: 'right' },
  { key: 'owner', name: '负责人', width: 100 },
  { key: 'createdAt', name: '下单时间', width: 170 },
  { key: 'remark', name: '备注', width: 260 },
  { key: 'status', name: '状态', width: 100, align: 'center', fixed: 'right' }
])

const storeColumns = defineTableColumns([
  { key: 'name', name: '门店名称', width: 140, fixed: 'left' },
  {
    key: 'base',
    name: '基础信息',
    children: [
      { key: 'manager', name: '店长', width: 110 },
      { key: 'city', name: '城市', width: 100 },
      { key: 'area', name: '门店面积', width: 110 },
      { key: 'openedAt', name: '开业日期', width: 120, align: 'center' }
    ]
  },
  {
    key: 'sales',
    name: '销售业绩',
    children: [
      { key: 'monthSales', name: '月销售额', width: 150, align: 'right' },
      { key: 'quarterSales', name: '季度销售额', width: 150, align: 'right' },
      { key: 'avgTicket', name: '客单价', width: 120, align: 'right' },
      { key: 'grossMargin', name: '毛利率', width: 120, align: 'right' }
    ]
  },
  {
    key: 'service',
    name: '服务指标',
    children: [
      { key: 'members', name: '会员数', width: 120, align: 'right' },
      { key: 'goodRate', name: '好评率', width: 110, align: 'right' },
      { key: 'complaints', name: '投诉数', width: 110, align: 'right' }
    ]
  },
  { key: 'rating', name: '综合评级', width: 110, fixed: 'right', align: 'center' }
])

const storeData = shallowRef([
  {
    id: 1,
    name: '上海旗舰店',
    manager: '林知夏',
    city: '上海',
    area: 860,
    openedAt: '2021-05-01',
    monthSales: 1280000,
    quarterSales: 3620000,
    avgTicket: 328,
    grossMargin: '38%',
    members: 12600,
    goodRate: '98.6%',
    complaints: 2,
    rating: 'A+'
  },
  {
    id: 2,
    name: '杭州西湖店',
    manager: '顾言',
    city: '杭州',
    area: 520,
    openedAt: '2022-03-18',
    monthSales: 760000,
    quarterSales: 2140000,
    avgTicket: 265,
    grossMargin: '34%',
    members: 7800,
    goodRate: '97.2%',
    complaints: 4,
    rating: 'A'
  },
  {
    id: 3,
    name: '北京朝阳店',
    manager: '许清远',
    city: '北京',
    area: 680,
    openedAt: '2020-10-09',
    monthSales: 980000,
    quarterSales: 2860000,
    avgTicket: 298,
    grossMargin: '36%',
    members: 9500,
    goodRate: '96.8%',
    complaints: 6,
    rating: 'A'
  },
  {
    id: 4,
    name: '深圳南山店',
    manager: '沈嘉禾',
    city: '深圳',
    area: 460,
    openedAt: '2023-06-22',
    monthSales: 610000,
    quarterSales: 1680000,
    avgTicket: 242,
    grossMargin: '31%',
    members: 5300,
    goodRate: '95.4%',
    complaints: 8,
    rating: 'B+'
  },
  {
    id: 5,
    name: '成都春熙店',
    manager: '周予安',
    city: '成都',
    area: 380,
    openedAt: '2024-01-15',
    monthSales: 480000,
    quarterSales: 1320000,
    avgTicket: 218,
    grossMargin: '29%',
    members: 4200,
    goodRate: '94.1%',
    complaints: 11,
    rating: 'B'
  },
  {
    id: 6,
    name: '武汉江汉店',
    manager: '陈默',
    city: '武汉',
    area: 410,
    openedAt: '2024-08-08',
    monthSales: 450000,
    quarterSales: 1210000,
    avgTicket: 205,
    grossMargin: '28%',
    members: 3600,
    goodRate: '93.6%',
    complaints: 9,
    rating: 'B'
  }
])

const treeColumns = defineTableColumns([
  { key: 'name', name: '组织名称', width: 220, fixed: 'left' },
  { key: 'type', name: '类型', width: 110, align: 'center' },
  { key: 'leader', name: '负责人', width: 120 },
  { key: 'headcount', name: '编制', width: 100, align: 'center' },
  { key: 'onDuty', name: '在岗', width: 100, align: 'center' },
  { key: 'budget', name: '年度预算', width: 140, align: 'right' },
  { key: 'city', name: '办公城市', width: 130 },
  { key: 'duty', name: '职责说明', width: 300 }
])

const treeData = shallowRef([
  {
    id: 1,
    name: '技术中心',
    type: '一级部门',
    leader: '陈默',
    headcount: 95,
    onDuty: 88,
    budget: 28600000,
    city: '杭州',
    duty: '负责基础架构、产品研发与质量保障，支撑全产品线交付。',
    children: [
      {
        id: 11,
        name: '前端组',
        type: '团队',
        leader: '林知夏',
        headcount: 22,
        onDuty: 21,
        budget: 6400000,
        city: '上海',
        duty: '负责桌面端与移动端组件库、演示文档站建设。'
      },
      {
        id: 12,
        name: '后端组',
        type: '团队',
        leader: '顾言',
        headcount: 30,
        onDuty: 28,
        budget: 9200000,
        city: '杭州',
        duty: '负责核心服务、开放平台与稳定性治理。'
      },
      {
        id: 13,
        name: '质量保障组',
        type: '团队',
        leader: '许清远',
        headcount: 13,
        onDuty: 12,
        budget: 3600000,
        city: '成都',
        duty: '负责自动化测试、发布卡点与线上质量巡检。'
      }
    ]
  },
  {
    id: 2,
    name: '产品与设计中心',
    type: '一级部门',
    leader: '苏晚晴',
    headcount: 38,
    onDuty: 35,
    budget: 12800000,
    city: '上海',
    duty: '负责产品规划、体验设计与品牌视觉统一。',
    children: [
      {
        id: 21,
        name: '产品组',
        type: '团队',
        leader: '周予安',
        headcount: 16,
        onDuty: 15,
        budget: 5200000,
        city: '上海',
        duty: '负责需求分析、版本规划与跨团队协作推进。'
      },
      {
        id: 22,
        name: '设计组',
        type: '团队',
        leader: '江屿',
        headcount: 12,
        onDuty: 11,
        budget: 3900000,
        city: '深圳',
        duty: '负责设计系统、图标资源与品牌视觉输出。'
      }
    ]
  },
  {
    id: 3,
    name: '数据智能中心',
    type: '一级部门',
    leader: '唐梨',
    headcount: 42,
    onDuty: 40,
    budget: 15400000,
    city: '北京',
    duty: '负责数据平台、算法模型与经营分析支持。',
    children: [
      {
        id: 31,
        name: '数据平台组',
        type: '团队',
        leader: '沈嘉禾',
        headcount: 20,
        onDuty: 19,
        budget: 7600000,
        city: '北京',
        duty: '负责离线数仓、实时链路与指标口径治理。'
      },
      {
        id: 32,
        name: '算法组',
        type: '团队',
        leader: '唐梨',
        headcount: 14,
        onDuty: 14,
        budget: 5800000,
        city: '北京',
        duty: '负责搜索排序、推荐策略与离线评估体系。'
      }
    ]
  }
])

const taskColumns = defineTableColumns([
  { key: 'title', name: '任务名称', width: 160 },
  { key: 'owner', name: '负责人', width: 100 },
  { key: 'status', name: '状态', width: 100, align: 'center' },
  { key: 'detail', name: '详细说明', width: 380, textEllipsis: true }
])

const tasks = shallowRef([
  {
    id: 1,
    title: '表格性能优化',
    owner: '林知夏',
    status: '进行中',
    createdAt: '2026-11-18 10:20',
    detail:
      '梳理虚拟滚动渲染路径，减少滚动时的单元格重绘与类名拼接开销，并补充万行数据量下的长任务排查记录。'
  },
  {
    id: 2,
    title: '多级表头规范',
    owner: '沈嘉禾',
    status: '已完成',
    createdAt: '2026-11-12 09:05',
    detail: '统一分组表头的层级、对齐与固定列约束，补齐文档示例，确保嵌套表头不会错误设置 fixed。'
  },
  {
    id: 3,
    title: '树形展开交互',
    owner: '周予安',
    status: '待开始',
    createdAt: '2026-11-20 15:40',
    detail: '确认展开按钮位置与首列宽度自适应方案，补充大数据量树形结构下的展开收起回归用例。'
  },
  {
    id: 4,
    title: '长文本提示',
    owner: '江屿',
    status: '进行中',
    createdAt: '2026-11-21 11:15',
    detail: '调整悬浮约 200ms 后的全文提示定位与滚动收起逻辑，避免虚拟滚动回收行后提示残留。'
  }
])
</script>
