/**
 * AI 数据库建模的 11 个对话工具：8 个映射 `/ai-db-api` REST 端点（SQLite 持久化，见 api.ts），
 * renderStats / renderErDiagram / renderDataTable 为纯渲染工具（execute 只做本地校验，
 * 不发起任何请求，数据来自工具入参 JSON 或面板打开时的最新拉取）。
 * execute 全部走 api.ts 或本地校验，错误文案由服务端 400/404 响应透出后回灌模型自行修正。
 * 追问工具 askQuestion 由 UAiChat 内置注入，此处不重复注册。
 */
import { defineTool, type ChatTool } from '@veltra/ai'
import {
  ChartPie,
  CirclePlus,
  Database,
  Delete,
  Edit,
  FormTable,
  Link,
  List,
  Relativity,
  Search,
  Share
} from '@veltra/icons/normal'

import {
  AGGREGATION_FUNCS,
  COLUMN_TYPES,
  createTable,
  deleteTable,
  getRelationships,
  getTables,
  insertRows,
  queryData,
  RELATIONSHIP_TYPES,
  replaceRelationships,
  updateTable,
  type QueryDataParams,
  type RelationshipDef,
  type RowData,
  type RowsResponse,
  type StatsResponse,
  type TableDef
} from './api'
import DataTablePanel from './data-table-panel.vue'
import ErPanel from './er-panel.vue'
import {
  DATA_TABLE_ALIGNS,
  resolveDataTableColumns,
  validateRenderDataTableInput,
  type RenderDataTableInput
} from './render-data-table-input'
import { CHART_TYPES, validateRenderStatsInput, type RenderStatsInput } from './render-stats-input'
import StatsReport from './stats-report.vue'

/** 列定义 JSON Schema 片段（写入表 / 更新表共用） */
const columnsSchema = {
  type: 'array',
  description: '列定义列表（至少一列，列名在表内不可重复）',
  items: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: '列名（snake_case；主键列固定为 id，外键列用 <关联表名>_id，如 supplier_id）'
      },
      type: { type: 'string', enum: [...COLUMN_TYPES], description: '列类型' },
      primaryKey: {
        type: 'boolean',
        description: '是否主键（一表至多一个，隐含非空且唯一；主键列名固定为 id）'
      },
      nullable: { type: 'boolean', description: '是否可空（默认不可空）' },
      comment: { type: 'string', description: '列备注（可选）' }
    },
    required: ['name', 'type']
  }
}

/** 表定义入参（写入表 / 更新表共用）：name + columns + 可选 module */
const tableSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', description: '表名（snake_case 英文，如 user_order）' },
    module: {
      type: 'string',
      description: '所属中文业务模块名（如「商品」「采购」「会员」），可选；缺省即未分组'
    },
    columns: {
      ...columnsSchema,
      description: '列定义（每表恰好一个主键列且列名为 id；外键列命名为 <关联表名>_id）'
    }
  },
  required: ['name', 'columns']
}

/** ER 图面板标题：取解析后的 summary 入参，缺省回落固定标题 */
function erPanelTitle(args: { summary?: string } | undefined): string {
  const summary = typeof args?.summary === 'string' ? args.summary.trim() : ''
  return summary ? `ER 图：${summary}` : '库全貌 ER 图'
}

/** 统计报告面板标题：取解析后的 summary 入参，缺省回落固定标题 */
function statsPanelTitle(args: RenderStatsInput | undefined): string {
  const summary = typeof args?.summary === 'string' ? args.summary.trim() : ''
  return summary ? `统计报告：${summary}` : '统计报告'
}

/** 数据表格面板标题：取解析后的 summary 入参，缺省回落固定标题 */
function dataTablePanelTitle(args: { summary?: string } | undefined): string {
  const summary = typeof args?.summary === 'string' ? args.summary.trim() : ''
  return summary ? `数据表格：${summary}` : '数据表格'
}

export const dbTools: ChatTool[] = [
  defineTool<Record<string, never>, { tables: TableDef[] }>({
    name: 'getTables',
    description: '获取数据库中的全部表（含每张表的列定义）。建模前先调用了解现状，避免重复建表。',
    label: '获取表',
    icon: List,
    defer: true,
    parameters: { type: 'object', properties: {} },
    execute: (_args, { signal }) => getTables(signal)
  }),
  defineTool<TableDef, { table: TableDef }>({
    name: 'createTable',
    description:
      '新建一张表（含列定义）。表名不可与已有表重复；每表恰好一个主键列且列名固定为 id，外键列命名为 <关联表名>_id；建模产出表结构时用本工具落库。',
    label: '写入表',
    icon: Database,
    defer: true,
    parameters: tableSchema,
    execute: (args, { signal }) => createTable(args, signal)
  }),
  defineTool<{ name: string; table: TableDef }, { table: TableDef; prunedRelationships: number }>({
    name: 'updateTable',
    description:
      '更新已存在的表定义（整体替换列定义）。name 为现有表名；body 的 name 与其不同即改名（引用它的关系会级联更新）。注意：改名或删列可能剪除失效的关系。',
    label: '更新表',
    icon: Edit,
    defer: true,
    parameters: {
      type: 'object',
      properties: { name: { type: 'string', description: '要更新的现有表名' }, table: tableSchema },
      required: ['name', 'table']
    },
    execute: (args, { signal }) => updateTable(args.name, args.table, signal)
  }),
  defineTool<{ name: string }, { removedRelationships: number }>({
    name: 'deleteTable',
    description: '删除指定表（危险操作，需用户确认；连带删除其行数据与引用它的实体关系）。',
    label: '删除表',
    icon: Delete,
    defer: true,
    needsConfirm: true,
    parameters: {
      type: 'object',
      properties: { name: { type: 'string', description: '要删除的表名' } },
      required: ['name']
    },
    execute: (args, { signal }) => deleteTable(args.name, signal)
  }),
  defineTool<{ table: string; rows: RowData[] }, { inserted: number; total: number }>({
    name: 'insertRows',
    description:
      '向指定表批量写入行数据。每行是「列名 → 值」对象，不可空列必须给值；date 列用 YYYY-MM-DD。',
    label: '写入数据',
    icon: CirclePlus,
    defer: true,
    parameters: {
      type: 'object',
      properties: {
        table: { type: 'string', description: '目标表名' },
        rows: {
          type: 'array',
          description: '行数据列表（键为列名，值按列类型）',
          items: { type: 'object', description: '一行数据' }
        }
      },
      required: ['table', 'rows']
    },
    execute: (args, { signal }) => insertRows(args.table, args.rows, signal)
  }),
  defineTool<QueryDataParams, RowsResponse | StatsResponse>({
    name: 'queryData',
    description:
      '查询单表数据：不带 groupBy/aggregations 时返回明细行（filter 为受控等值过滤，null 匹配空值）；带 groupBy 或 aggregations 时做聚合统计，聚合计算在服务端完成——所有数字统计一律用本工具，禁止自行计算。响应含 display 展示投影（列标题为中文 comment、外键值已解析为关联名称、不含主键列），可直接用于组装 renderStats 的入参。',
    label: '查询数据',
    icon: Search,
    defer: true,
    omitFromHistory: true,
    // 无 render：查询结果只作 AI 中间数据，步骤条仍显示（展开可见参数与结果），不渲染结果表卡片
    parameters: {
      type: 'object',
      properties: {
        table: { type: 'string', description: '目标表名' },
        filter: { type: 'object', description: '等值过滤条件（可选，键为列名）' },
        groupBy: {
          type: 'array',
          description: '分组维度列（可选；聚合查询用）',
          items: { type: 'string' }
        },
        aggregations: {
          type: 'array',
          description: '聚合列表（可选；带 groupBy 时必须至少一项）',
          items: {
            type: 'object',
            properties: {
              func: { type: 'string', enum: [...AGGREGATION_FUNCS], description: '聚合函数' },
              column: {
                type: 'string',
                description: '聚合列（count 可省略；sum/avg/min/max 用 number 列）'
              }
            },
            required: ['func']
          }
        }
      },
      required: ['table']
    },
    execute: (args, { signal }) => queryData(args, signal)
  }),
  defineTool<RenderStatsInput, { rendered: boolean; charts: number }>({
    name: 'renderStats',
    description:
      '渲染统计报告（纯渲染，不查数据、不发起请求）：把此前 queryData 的查询结果组装为「中文摘要 + 多图表」报告，在右侧面板打开。summary 为中文结论；charts 可多张（bar/line/pie），labels 与系列名用中文（取查询结果 display 投影的中文标题与关联名称）；所有数字取自查询结果，不要自行计算。',
    label: '统计报告',
    icon: ChartPie,
    defer: true,
    render: StatsReport,
    // 面板工具：统计报告渲染在右侧侧边面板（生成中 / 失败态由 stats-report.vue 分流），
    // 新调用自动打开聚焦，卡片保留「查看面板」入口切回历史调用
    renderTo: 'panel',
    // 图表需要横向空间，与 renderErDiagram 同宽（面板可拖拽调节）
    panelWidth: 720,
    panelTitle: statsPanelTitle,
    parameters: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: '中文统计结论摘要（非空）' },
        charts: {
          type: 'array',
          description: '图表列表（可多张，可为空数组）',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: [...CHART_TYPES], description: '图表类型' },
              title: { type: 'string', description: '图表标题（可选）' },
              data: {
                type: 'object',
                description: '图表数据',
                properties: {
                  labels: {
                    type: 'array',
                    description: '分类轴标签（中文）',
                    items: { type: 'string' }
                  },
                  series: {
                    type: 'array',
                    description: '数据系列（至少一个）',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string', description: '系列名（中文）' },
                        values: {
                          type: 'array',
                          description: '数值数组（与 labels 等长）',
                          items: { type: 'number' }
                        }
                      },
                      required: ['name', 'values']
                    }
                  }
                },
                required: ['labels', 'series']
              }
            },
            required: ['type', 'data']
          }
        }
      },
      required: ['summary', 'charts']
    },
    execute: (args) => {
      const result = validateRenderStatsInput(args)
      if (!result.ok) throw new Error(result.error)
      return { rendered: true, charts: result.value.charts.length }
    }
  }),
  defineTool<RenderDataTableInput, { rendered: boolean; rows: number; columns: number }>({
    name: 'renderDataTable',
    description:
      '在右侧面板渲染长数据表格（纯 JSON 入参，不解析也不输出 Markdown / HTML）：summary 为中文摘要（面板标题），columns 可选列定义（key / label / align / width），rows 为行对象数组（键为列 key，值只能是 string / number / boolean / null）。适合展示数据库查询明细、Excel 分析结果或任意长表格，超过 80 行自动虚拟滚动；用户要求查看长数据 / 明细表格时调用本工具，禁止把长数据拼成 Markdown 表格输出到回复。',
    label: '数据表格',
    icon: FormTable,
    defer: true,
    render: DataTablePanel,
    // 面板工具：长表格渲染在右侧侧边面板，新调用自动打开聚焦，卡片保留「查看面板」入口切回历史调用
    renderTo: 'panel',
    // 长表格列多时需要横向空间，默认宽于统计报告（面板可拖拽调节）
    panelWidth: 900,
    panelTitle: dataTablePanelTitle,
    parameters: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: '中文一句话摘要（作卡片与面板标题）' },
        columns: {
          type: 'array',
          description: '列定义列表（可选；缺省按 rows 的键自动推导）',
          items: {
            type: 'object',
            properties: {
              key: { type: 'string', description: '列 key（对应 rows 对象中的键）' },
              label: { type: 'string', description: '中文列标题（可选，缺省用 key）' },
              align: {
                type: 'string',
                enum: [...DATA_TABLE_ALIGNS],
                description: '对齐方式（可选；数值列缺省右对齐）'
              },
              width: { type: 'number', description: '列宽 px（可选）' }
            },
            required: ['key']
          }
        },
        rows: {
          type: 'array',
          description:
            '行数据 JSON 数组：每行是「列 key → 标量值」对象（string / number / boolean / null）；支持长数组虚拟滚动',
          items: { type: 'object', description: '一行数据' }
        }
      },
      required: ['summary', 'rows']
    },
    execute: (args) => {
      const result = validateRenderDataTableInput(args)
      if (!result.ok) throw new Error(result.error)
      return {
        rendered: true,
        rows: result.value.rows.length,
        columns: resolveDataTableColumns(result.value).length
      }
    }
  }),
  defineTool<Record<string, never>, { relationships: RelationshipDef[] }>({
    name: 'getRelationships',
    description: '获取全部实体关系（表与表之间的一对一 / 一对多 / 多对多关联）。',
    label: '获取实体关系',
    icon: Link,
    defer: true,
    parameters: { type: 'object', properties: {} },
    execute: (_args, { signal }) => getRelationships(signal)
  }),
  defineTool<{ relationships: RelationshipDef[] }, { relationships: RelationshipDef[] }>({
    name: 'updateRelationships',
    description:
      '全量覆盖实体关系。每条关系给出 type 与两端（from/to：表名 + 列名），两端引用的表和列必须已存在（外键列须先建到表里）；建议先 getTables / getRelationships 再全量提交。',
    label: '更新实体关系',
    icon: Share,
    defer: true,
    parameters: {
      type: 'object',
      properties: {
        relationships: {
          type: 'array',
          description: '完整关系列表（整体替换现有关系）',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: [...RELATIONSHIP_TYPES], description: '关系类型' },
              from: {
                type: 'object',
                description: '关系起点端',
                properties: {
                  table: { type: 'string', description: '表名' },
                  column: { type: 'string', description: '列名（如外键列）' }
                },
                required: ['table', 'column']
              },
              to: {
                type: 'object',
                description: '关系终点端',
                properties: {
                  table: { type: 'string', description: '表名' },
                  column: { type: 'string', description: '列名（如被引用的主键）' }
                },
                required: ['table', 'column']
              }
            },
            required: ['type', 'from', 'to']
          }
        }
      },
      required: ['relationships']
    },
    execute: (args, { signal }) => replaceRelationships(args.relationships, signal)
  }),
  defineTool<{ summary?: string }, { rendered: boolean }>({
    name: 'renderErDiagram',
    description:
      '渲染库全貌 ER 图（纯渲染，不查数据、不发起请求）：在右侧面板打开可交互 ER 图，面板自动拉取库内最新表与关系，支持拖拽表节点、缩放与按模块过滤。仅在建模刚完成（首次交付全部表 + 关系）或用户主动要求查看库全貌 / ER 图时调用，统计分析、查询、造数据、改表等流程不要调用；summary 用一句中文概括本次展示内容。',
    label: '查看 ER 图',
    icon: Relativity,
    defer: true,
    render: ErPanel,
    // 面板工具：render 组件渲染在右侧侧边面板，新调用自动打开，卡片保留「查看面板」入口
    renderTo: 'panel',
    // ER 图需要大画布，默认面板宽于最小值（320），面板可拖拽调节
    panelWidth: 720,
    panelTitle: erPanelTitle,
    parameters: {
      type: 'object',
      properties: {
        summary: {
          type: 'string',
          description: '中文一句话摘要（如「进销存系统 8 张表全貌」，作卡片与面板标题）'
        }
      },
      required: ['summary']
    },
    execute: (args) => {
      const summary = typeof args.summary === 'string' ? args.summary.trim() : ''
      if (!summary) throw new Error('summary 必须是非空中文一句话')
      return { rendered: true }
    }
  })
]
