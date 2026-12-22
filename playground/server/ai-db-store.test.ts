import { DatabaseSync } from 'node:sqlite'

import type { Hono } from 'hono'
import { describe, expect, it } from 'vite-plus/test'

import { createPersistentAiDbApp } from './ai-db-store'

const JSON_HEADERS = { 'content-type': 'application/json' }

async function post(app: Hono, path: string, body: unknown): Promise<Response> {
  return app.request(path, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) })
}

async function put(app: Hono, path: string, body: unknown): Promise<Response> {
  return app.request(path, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(body) })
}

const authorsTable = {
  name: 'authors',
  columns: [
    { name: 'id', type: 'number', primaryKey: true },
    { name: 'name', type: 'string', comment: '作者' }
  ]
}

const booksTable = {
  name: 'books',
  columns: [
    { name: 'id', type: 'number', primaryKey: true },
    { name: 'title', type: 'string', comment: '书名' },
    { name: 'author_id', type: 'number', comment: '作者' }
  ]
}

describe('AI 数据库建模 SQLite 持久化', () => {
  it('表 / 行 / 关系落盘后，新实例（模拟后端重启）完整恢复且后续变更继续持久化', async () => {
    const database = new DatabaseSync(':memory:', { enableForeignKeyConstraints: true })
    try {
      const first = createPersistentAiDbApp(database)
      expect((await post(first, '/tables', authorsTable)).status).toBe(200)
      expect((await post(first, '/tables', booksTable)).status).toBe(200)
      expect(
        (await post(first, '/tables/authors/rows', { rows: [{ id: 1, name: '鲁迅' }] })).status
      ).toBe(200)
      expect(
        (
          await post(first, '/tables/books/rows', {
            rows: [{ id: 10, title: '呐喊', author_id: 1 }]
          })
        ).status
      ).toBe(200)
      const relationships = [
        {
          type: '1-n',
          from: { table: 'books', column: 'author_id' },
          to: { table: 'authors', column: 'id' }
        }
      ]
      expect((await put(first, '/relationships', { relationships })).status).toBe(200)

      // 模拟重启：同一 SQLite 文件重新创建 app，从 SQLite 恢复工作集
      const second = createPersistentAiDbApp(database)
      const tablesBody = (await (await second.request('/tables')).json()) as {
        tables: { name: string }[]
      }
      expect(tablesBody.tables.map((table) => table.name)).toEqual(['authors', 'books'])
      expect(await (await second.request('/tables/authors/rows')).json()).toMatchObject({
        ok: true,
        rows: [{ id: 1, name: '鲁迅' }],
        total: 1
      })
      expect(await (await second.request('/tables/books/rows')).json()).toMatchObject({
        ok: true,
        rows: [{ id: 10, title: '呐喊', author_id: 1 }],
        total: 1
      })
      expect(await (await second.request('/relationships')).json()).toEqual({
        ok: true,
        relationships
      })

      // 重启后的改名（级联关系）与删表也要落盘
      expect(
        (await put(second, '/tables/authors', { ...authorsTable, name: 'writers' })).status
      ).toBe(200)
      const third = createPersistentAiDbApp(database)
      const renamed = (await (await third.request('/tables')).json()) as {
        tables: { name: string }[]
      }
      expect(renamed.tables.map((table) => table.name)).toEqual(['books', 'writers'])
      expect(await (await third.request('/relationships')).json()).toEqual({
        ok: true,
        relationships: [
          {
            type: '1-n',
            from: { table: 'books', column: 'author_id' },
            to: { table: 'writers', column: 'id' }
          }
        ]
      })
      expect(await (await third.request('/tables/writers/rows')).json()).toMatchObject({
        rows: [{ id: 1, name: '鲁迅' }],
        total: 1
      })

      expect((await third.request('/tables/writers', { method: 'DELETE' })).status).toBe(200)
      const fourth = createPersistentAiDbApp(database)
      const afterDelete = (await (await fourth.request('/tables')).json()) as {
        tables: { name: string }[]
      }
      expect(afterDelete.tables.map((table) => table.name)).toEqual(['books'])
      expect(await (await fourth.request('/relationships')).json()).toEqual({
        ok: true,
        relationships: []
      })
    } finally {
      database.close()
    }
  })
})
