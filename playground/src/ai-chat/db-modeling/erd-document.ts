/**
 * 库内表 + 关系 → erd-editor 的 v3 storage 文档（JSON 字符串）。
 * er-view.vue 以完整 erd-editor 消费（不设 readonly，允许拖拽调整，编辑不回写服务端），
 * value 只认该格式（DBML / SQL 仅为编辑器导入格式，不经本模块），
 * 契约镜像 @dineug/erd-editor v5 内置的 erd-editor-schema（未单独发 npm 包）。
 */
import type { ColumnType, RelationshipDef, TableDef } from './api'

/** 列选项位标记（ColumnOption.primaryKey / notNull） */
const PRIMARY_KEY = 2
const NOT_NULL = 8

/**
 * 关系端基数（画在关系线 end 端）。erd 约定 start = 被引用端、end = 外键端，
 * 与 API 的 from（外键端）/ to（被引用端）相反，转换时需对调。
 */
const CARDINALITY = { zeroOne: 2, oneOnly: 8, zeroN: 4, oneN: 16 } as const

/** 列类型 → 展示用 SQL 数据类型 */
const DATA_TYPES: Record<ColumnType, string> = {
  string: 'VARCHAR(255)',
  number: 'INT',
  boolean: 'BOOLEAN',
  date: 'DATE'
}

/** 无 module 表归属的区块名 */
const UNGROUPED_MODULE = '未分组'

/**
 * 展示列位（erd-editor settings.show）：只留列注释 / 数据类型 / 主键标记 / 关系线。
 * 隐藏空表注释占位、始终为空的默认值列与 NULL 列，避免无信息的占位列把表格拉宽。
 */
const SHOW_COLUMN_COMMENT = 2
const SHOW_COLUMN_DATA_TYPE = 4
const SHOW_COLUMN_PRIMARY_KEY = 32
const SHOW_RELATIONSHIP = 256
const SHOW_MASK =
  SHOW_COLUMN_COMMENT | SHOW_COLUMN_DATA_TYPE | SHOW_COLUMN_PRIMARY_KEY | SHOW_RELATIONSHIP
/** 注释列最大宽度（px）：长中文注释截断，避免单表过宽 */
const MAX_COMMENT_WIDTH = 130
/** 文档设置锁定位（erd-editor 默认锁定视口 / 格式等项，屏幕上的缩放拖拽不受限） */
const LOCK_SETTINGS = 63

/** 模块分区布局：区块内单列竖排；区块按双列贪心平衡排布（间距明显大于区块内表间距） */
const TABLE_GAP_Y = 24
const BLOCK_GAP_X = 40
const BLOCK_GAP_Y = 56
/** 右列首个区块的起始高度（场景坐标）：避开编辑器右上角小地图 */
const MINIMAP_CLEAR_Y = 240

/** 单表尺寸近似 erd-editor 实际排布：文本按 12px 字号估算（CJK 12 / ASCII 6.5） */
const TEXT_MIN_WIDTH = 60
const TEXT_PADDING = 2
const ASCII_CHAR_WIDTH = 6.5
const CJK_CHAR_WIDTH = 12
const COLUMN_GAP = 8
const TABLE_COLUMN_BASE = 32
const TABLE_CHROME_WIDTH = 18
const TABLE_WIDTH_SLACK = 8
/** 表格高度：上内边距 9 + 表头 20 + 列行 24 × n + 描边 1 */
const TABLE_HEIGHT_BASE = 30
const COLUMN_ROW_HEIGHT = 24
/** 首屏自适应取景：左右 / 顶部留白与底部悬浮工具栏让位（像素） */
const FIT_PADDING_X = 16
const FIT_PADDING_TOP = 12
const FIT_PADDING_BOTTOM = 56
const MIN_ZOOM = 0.1

const tableId = (name: string) => `t:${name}`
const columnId = (tableName: string, columnName: string) => `c:${tableName}:${columnName}`

/** 画布坐标 / 尺寸 */
type Position = { x: number; y: number }
type Size = { width: number; height: number }
/** erd-editor 画布视口尺寸（不含顶部工具栏） */
export type ErdViewport = Size

/**
 * 关系类型 + 外键可空性 → end 端基数：
 * 1-1 / 1-n 按外键 nullable 取 0.. 或 1.. 变体；n-n 记法不存在鸦脚对等物，按 1-n 落 crow foot。
 */
function endCardinality(
  relationship: RelationshipDef,
  tablesByName: Map<string, TableDef>
): number {
  const fkColumn = tablesByName
    .get(relationship.from.table)
    ?.columns.find((column) => column.name === relationship.from.column)
  const nullable = fkColumn?.nullable ?? false
  if (relationship.type === '1-1') return nullable ? CARDINALITY.zeroOne : CARDINALITY.oneOnly
  return nullable ? CARDINALITY.zeroN : CARDINALITY.oneN
}

/** 近似 erd-editor 的 12px 文本宽度：全角 / CJK 12px，ASCII 6.5px；最小 60px + 2px 余量 */
function textWidth(text: string): number {
  let width = 0
  for (const char of text) {
    width += char.codePointAt(0)! > 0x2e80 ? CJK_CHAR_WIDTH : ASCII_CHAR_WIDTH
  }
  return Math.max(Math.ceil(width) + TEXT_PADDING, TEXT_MIN_WIDTH)
}

/** 单表尺寸：按 erd-editor 实际列宽公式估算（列名 / 类型 / 注释三列 + 注释宽度上限） */
export function tableSize(table: TableDef): Size {
  const nameWidth = Math.max(
    TEXT_MIN_WIDTH,
    ...table.columns.map((column) => textWidth(column.name))
  )
  const typeWidth = Math.max(
    TEXT_MIN_WIDTH,
    ...table.columns.map((column) => textWidth(DATA_TYPES[column.type]))
  )
  const commentWidth = Math.min(
    MAX_COMMENT_WIDTH,
    Math.max(TEXT_MIN_WIDTH, ...table.columns.map((column) => textWidth(column.comment ?? '')))
  )
  const contentWidth =
    TABLE_COLUMN_BASE +
    (nameWidth + COLUMN_GAP) +
    (typeWidth + COLUMN_GAP) +
    (commentWidth + COLUMN_GAP)
  return {
    width:
      Math.max(contentWidth, TABLE_COLUMN_BASE + 3 * TEXT_MIN_WIDTH) +
      TABLE_CHROME_WIDTH +
      TABLE_WIDTH_SLACK,
    height: TABLE_HEIGHT_BASE + table.columns.length * COLUMN_ROW_HEIGHT
  }
}

/** 区块内单列竖排：返回各表相对坐标与区块尺寸 */
function layoutBlock(tables: TableDef[]): { positions: Map<string, Position>; size: Size } {
  const positions = new Map<string, Position>()
  let y = 0
  let width = 0
  for (const table of tables) {
    const size = tableSize(table)
    positions.set(table.name, { x: 0, y })
    width = Math.max(width, size.width)
    y += size.height + TABLE_GAP_Y
  }
  return { positions, size: { width, height: tables.length > 0 ? y - TABLE_GAP_Y : 0 } }
}

/**
 * 模块分区布局：按 module 分桶（缺省归未分组），同模块表在同一区块内竖排；
 * 区块按双列贪心放入较矮列（平衡列高），右列整体下移避开右上角小地图。
 * 区块间距明显大于区块内表间距——「有关联的表放一起」由同模块相邻实现。
 */
function moduleLayout(tables: TableDef[]): { positions: Position[]; bounds: Size } {
  const buckets = new Map<string, TableDef[]>()
  for (const table of tables) {
    const moduleName = table.module?.trim() || UNGROUPED_MODULE
    const bucket = buckets.get(moduleName)
    if (bucket) bucket.push(table)
    else buckets.set(moduleName, [table])
  }

  type PlacedBlock = { block: ReturnType<typeof layoutBlock>; y: number }
  type Column = {
    top: number
    cursor: number
    usedHeight: number
    width: number
    placed: PlacedBlock[]
  }
  const createColumn = (top: number): Column => ({
    top,
    cursor: top,
    usedHeight: 0,
    width: 0,
    placed: []
  })
  const left = createColumn(0)
  const right = createColumn(MINIMAP_CLEAR_Y)
  for (const bucket of buckets.values()) {
    const block = layoutBlock(bucket)
    const column = left.usedHeight <= right.usedHeight ? left : right
    const y = column.usedHeight === 0 ? column.top : column.cursor + BLOCK_GAP_Y
    column.placed.push({ block, y })
    column.cursor = y + block.size.height
    column.usedHeight =
      column.usedHeight === 0
        ? block.size.height
        : column.usedHeight + BLOCK_GAP_Y + block.size.height
    column.width = Math.max(column.width, block.size.width)
  }

  const rightX = left.width > 0 ? left.width + BLOCK_GAP_X : 0
  const positions = new Map<string, Position>()
  let height = 0
  const placeColumn = (column: Column, offsetX: number) => {
    for (const { block, y } of column.placed) {
      for (const [name, position] of block.positions) {
        positions.set(name, { x: offsetX + position.x, y: y + position.y })
      }
      height = Math.max(height, y + block.size.height)
    }
  }
  placeColumn(left, 0)
  placeColumn(right, rightX)
  const width = Math.max(left.width, right.width > 0 ? rightX + right.width : 0)

  return { positions: tables.map((table) => positions.get(table.name)!), bounds: { width, height } }
}

/** 文档设置：展示列位 + 注释上限 + 按视口计算的首屏取景（缩放 / 居中偏移） */
function buildSettings(bounds: Size, viewport?: ErdViewport): Record<string, unknown> {
  const settings: Record<string, unknown> = {
    show: SHOW_MASK,
    maxWidthComment: MAX_COMMENT_WIDTH,
    lockSettings: LOCK_SETTINGS
  }
  if (!viewport || viewport.width <= 0 || viewport.height <= 0) return settings
  if (bounds.width <= 0 || bounds.height <= 0) return settings

  const usableWidth = Math.max(0, viewport.width - FIT_PADDING_X * 2)
  const usableHeight = Math.max(0, viewport.height - FIT_PADDING_TOP - FIT_PADDING_BOTTOM)
  const rawZoom = Math.min(1, usableWidth / bounds.width, usableHeight / bounds.height)
  const zoomLevel = Math.max(MIN_ZOOM, Math.floor(rawZoom * 100) / 100)
  if (zoomLevel <= 0) return settings
  return {
    ...settings,
    zoomLevel,
    originX: Math.round((viewport.width - bounds.width * zoomLevel) / 2),
    originY: Math.round(FIT_PADDING_TOP + (usableHeight - bounds.height * zoomLevel) / 2)
  }
}

/** 转成 viewer `value` 可直接消费的文档字符串；空库产出空文档（viewer 渲染空画布） */
export function toErdDocumentValue(
  tables: TableDef[],
  relationships: RelationshipDef[],
  viewport?: ErdViewport
): string {
  const tablesByName = new Map(tables.map((table) => [table.name, table]))
  const { positions, bounds } = moduleLayout(tables)

  const tableEntities: Record<string, unknown> = {}
  const tableColumnEntities: Record<string, unknown> = {}
  tables.forEach((table, index) => {
    tableEntities[tableId(table.name)] = {
      id: tableId(table.name),
      name: table.name,
      columnIds: table.columns.map((column) => columnId(table.name, column.name)),
      ui: positions[index]
    }
    for (const column of table.columns) {
      tableColumnEntities[columnId(table.name, column.name)] = {
        id: columnId(table.name, column.name),
        tableId: tableId(table.name),
        name: column.name,
        dataType: DATA_TYPES[column.type],
        comment: column.comment ?? '',
        options: (column.primaryKey ? PRIMARY_KEY : 0) | (column.nullable ? 0 : NOT_NULL)
      }
    }
  })

  const relationshipEntities: Record<string, unknown> = {}
  relationships.forEach((relationship, index) => {
    const id = `r:${index}`
    relationshipEntities[id] = {
      id,
      relationshipType: endCardinality(relationship, tablesByName),
      start: {
        tableId: tableId(relationship.to.table),
        columnIds: [columnId(relationship.to.table, relationship.to.column)]
      },
      end: {
        tableId: tableId(relationship.from.table),
        columnIds: [columnId(relationship.from.table, relationship.from.column)]
      }
    }
  })

  return JSON.stringify({
    $schema: 'https://raw.githubusercontent.com/dineug/erd-editor/main/json-schema/schema.json',
    version: '3.0.0',
    settings: buildSettings(bounds, viewport),
    doc: {
      tableIds: tables.map((table) => tableId(table.name)),
      relationshipIds: relationships.map((_, index) => `r:${index}`)
    },
    collections: { tableEntities, tableColumnEntities, relationshipEntities }
  })
}
