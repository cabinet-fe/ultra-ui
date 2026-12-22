import type { DatabaseSync } from 'node:sqlite'

import {
  createAiDb,
  createAiDbApp,
  type AiDb,
  type RelationshipDef,
  type RowData,
  type TableDef
} from './ai-db'
import { getDb } from './db'

/**
 * AI 数据库建模演示的 SQLite 持久化层（复用 playground 参考服务同一个 SQLite 文件）：
 * 表定义 / 行数据 / 关系分别存 ai_db_tables / ai_db_rows / ai_db_relationships，
 * 每次变更后整库在一个事务内落盘，重启后由 loadAiDb 恢复。
 */

function ensureSchema(database: DatabaseSync): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS ai_db_tables (
      name TEXT PRIMARY KEY,
      definition_json TEXT NOT NULL,
      position INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ai_db_rows (
      table_name TEXT NOT NULL,
      row_index INTEGER NOT NULL,
      row_json TEXT NOT NULL,
      PRIMARY KEY (table_name, row_index),
      FOREIGN KEY (table_name) REFERENCES ai_db_tables(name) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS ai_db_relationships (
      position INTEGER PRIMARY KEY,
      definition_json TEXT NOT NULL
    );
  `)
}

/** 从 SQLite 读取完整建模库；表 / 行 / 关系保持写入时的顺序 */
export function loadAiDb(database: DatabaseSync = getDb()): AiDb {
  ensureSchema(database)
  const db = createAiDb()

  const tables = database
    .prepare('SELECT name, definition_json FROM ai_db_tables ORDER BY position')
    .all() as Record<string, unknown>[]
  for (const record of tables) {
    let table: TableDef
    try {
      table = JSON.parse(String(record.definition_json)) as TableDef
    } catch {
      continue // 坏数据行跳过，不阻断服务启动
    }
    const name = String(record.name)
    db.tables.set(name, table)
    db.rows.set(name, [])
  }

  const rows = database
    .prepare('SELECT table_name, row_json FROM ai_db_rows ORDER BY table_name, row_index')
    .all() as Record<string, unknown>[]
  for (const record of rows) {
    const bucket = db.rows.get(String(record.table_name))
    if (!bucket) continue
    try {
      bucket.push(JSON.parse(String(record.row_json)) as RowData)
    } catch {
      // 跳过损坏行
    }
  }

  const relationships = database
    .prepare('SELECT definition_json FROM ai_db_relationships ORDER BY position')
    .all() as Record<string, unknown>[]
  for (const record of relationships) {
    try {
      db.relationships.push(JSON.parse(String(record.definition_json)) as RelationshipDef)
    } catch {
      // 跳过损坏关系
    }
  }

  return db
}

/** 全量同步工作集到 SQLite（事务内先清后写，失败回滚，避免半写状态） */
export function saveAiDb(db: AiDb, database: DatabaseSync = getDb()): void {
  ensureSchema(database)
  const insertTable = database.prepare(
    'INSERT INTO ai_db_tables (name, definition_json, position) VALUES (?, ?, ?)'
  )
  const insertRow = database.prepare(
    'INSERT INTO ai_db_rows (table_name, row_index, row_json) VALUES (?, ?, ?)'
  )
  const insertRelationship = database.prepare(
    'INSERT INTO ai_db_relationships (position, definition_json) VALUES (?, ?)'
  )

  database.exec('BEGIN IMMEDIATE')
  try {
    database.exec(
      'DELETE FROM ai_db_rows; DELETE FROM ai_db_tables; DELETE FROM ai_db_relationships;'
    )
    let tablePosition = 0
    for (const [name, table] of db.tables) {
      insertTable.run(name, JSON.stringify(table), tablePosition++)
      for (const [rowIndex, row] of (db.rows.get(name) ?? []).entries()) {
        insertRow.run(name, rowIndex, JSON.stringify(row))
      }
    }
    for (const [position, relationship] of db.relationships.entries()) {
      insertRelationship.run(position, JSON.stringify(relationship))
    }
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }
}

/** 创建带 SQLite 持久化的 /ai-db 子应用：启动时恢复，每次写入后同步落盘 */
export function createPersistentAiDbApp(database: DatabaseSync = getDb()) {
  const db = loadAiDb(database)
  return createAiDbApp(db, () => saveAiDb(db, database))
}
