import { defineTool, type ChatTool } from '@veltra/ai'
import { ChartPie, Download, FormTable, List, Search } from '@veltra/icons/normal'

import { AGGREGATION_FUNCS } from '../db-modeling/api'
import { createDbExcelExport, type ExportDbExcelParams, type ExportedExcelMeta } from './db-export'
import ExcelExportCard from './excel-export-card.vue'
import {
  analyzeExcelData,
  inspectExcelSheet,
  listExcelFileSummaries,
  previewExcelRows,
  type AnalyzeExcelParams,
  type AnalyzeExcelResult,
  type ExcelFileSummary,
  type ExcelSheetInspection,
  type PreviewExcelRowsParams,
  type PreviewExcelRowsResult
} from './store'

export const excelTools: ChatTool[] = [
  defineTool<Record<string, never>, { files: ExcelFileSummary[] }>({
    name: 'listExcelFiles',
    description:
      '列出当前页面已在本地解析加载的 Excel / CSV 文件清单（仅含 fileId、文件名、工作表名与行列数，不含原始行数据）。分析用户上传的表格前请先调用。',
    label: '查看 Excel 文件',
    icon: List,
    defer: true,
    parallel: true,
    parameters: { type: 'object', properties: {} },
    execute: () => ({ files: listExcelFileSummaries() })
  }),
  defineTool<{ fileId: string; sheetName?: string }, ExcelSheetInspection>({
    name: 'inspectExcelSheet',
    description:
      '获取指定 Excel 工作表的结构与列画像：列名、推断类型、非空/空值数、唯一值数、数值列 min/max/sum/avg，以及最多 3 行样例。绝不会加载全量数据。',
    label: '检查表格结构',
    icon: FormTable,
    defer: true,
    parallel: true,
    parameters: {
      type: 'object',
      properties: {
        fileId: { type: 'string', description: '文件 ID（来自 listExcelFiles）' },
        sheetName: { type: 'string', description: '工作表名称（缺省取第一张表）' }
      },
      required: ['fileId']
    },
    execute: ({ fileId, sheetName }) => inspectExcelSheet(fileId, sheetName)
  }),
  defineTool<PreviewExcelRowsParams, PreviewExcelRowsResult>({
    name: 'previewExcelRows',
    description:
      '分页预览 Excel 工作表中的少量原始行（limit 最大 20 行，支持 columns 挑选列）。结果已标记为 omitFromHistory，不会长期占用后续对话上下文。',
    label: '预览表格行',
    icon: Search,
    defer: true,
    parallel: true,
    omitFromHistory: true,
    parameters: {
      type: 'object',
      properties: {
        fileId: { type: 'string', description: '文件 ID（来自 listExcelFiles）' },
        sheetName: { type: 'string', description: '工作表名称（缺省取第一张表）' },
        offset: { type: 'number', description: '起始行偏移（0 开始，默认 0）' },
        limit: { type: 'number', description: '返回行数（默认 10，最大 20）' },
        columns: { type: 'array', description: '可选：仅返回指定列名', items: { type: 'string' } }
      },
      required: ['fileId']
    },
    execute: (args) => previewExcelRows(args)
  }),
  defineTool<AnalyzeExcelParams, AnalyzeExcelResult>({
    name: 'analyzeExcelData',
    description:
      '在本地对 Excel 数据执行过滤、分组（groupBy）、聚合统计（count/sum/avg/min/max）、排序与 TopN（最大 50 组），仅返回精简统计结果，禁止把原始 Excel 行拉进模型自己算。结果可配合 renderStats 在右侧面板生成图表报告。',
    label: '分析 Excel 数据',
    icon: ChartPie,
    defer: true,
    parallel: true,
    omitFromHistory: true,
    parameters: {
      type: 'object',
      properties: {
        fileId: { type: 'string', description: '文件 ID（来自 listExcelFiles）' },
        sheetName: { type: 'string', description: '工作表名称（缺省取第一张表）' },
        filters: {
          type: 'array',
          description: '过滤条件列表（AND 关系）',
          items: {
            type: 'object',
            properties: {
              column: { type: 'string', description: '列名' },
              op: {
                type: 'string',
                enum: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'contains'],
                description: '比较运算符'
              },
              value: { description: '比较值（string / number / boolean / null）' }
            },
            required: ['column', 'op', 'value']
          }
        },
        groupBy: { type: 'array', description: '分组列名列表', items: { type: 'string' } },
        aggregations: {
          type: 'array',
          description: '聚合定义列表（不传默认统计 count）',
          items: {
            type: 'object',
            properties: {
              func: {
                type: 'string',
                enum: ['count', 'sum', 'avg', 'min', 'max'],
                description: '聚合函数'
              },
              column: { type: 'string', description: '目标列名（count 可省略）' },
              alias: { type: 'string', description: '结果字段别名（可选）' }
            },
            required: ['func']
          }
        },
        sortBy: { type: 'string', description: '排序字段名（分组列或聚合别名）' },
        sortOrder: { type: 'string', enum: ['asc', 'desc'], description: '排序方向，默认 desc' },
        topN: { type: 'number', description: '最多返回组数（默认 20，最大 50）' }
      },
      required: ['fileId']
    },
    execute: (args) => analyzeExcelData(args)
  }),
  defineTool<ExportDbExcelParams, ExportedExcelMeta>({
    name: 'exportDbExcel',
    description:
      '查询数据库表并在浏览器本地生成 Excel（.xlsx）文件。支持与 queryData 相同的 filter / groupBy / aggregations 参数（聚合计算在服务端完成）：不传 groupBy / aggregations 导出明细行，传入则导出聚合统计。生成成功后模型回复中会出现下载按钮，用户点击即可下载；工具只返回文件名、行列数等元数据，不把数据行放进上下文。用户要求“查询数据库并导出 / 下载 Excel”时使用。',
    label: '导出数据库 Excel',
    icon: Download,
    defer: true,
    omitFromHistory: true,
    render: ExcelExportCard,
    renderTo: 'reply',
    terminal: true,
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
        },
        fileName: {
          type: 'string',
          description: '导出文件名（可选，如「销售报表」，自动补 .xlsx）'
        },
        sheetName: { type: 'string', description: '工作表名（可选，缺省取表名）' }
      },
      required: ['table']
    },
    execute: (args, { signal }) => createDbExcelExport(args, signal)
  })
]
