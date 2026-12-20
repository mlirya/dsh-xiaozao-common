/** Host half of 《小灶·通用版》. All game state lives in kitchen-core.js; this file only wires DSH. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Schema from '@deepseek-ai/schemastery'
import { createKitchen, DEFAULT_KITCHEN_CONFIG, fail, normalizeKitchenConfig } from './kitchen-core.js'

export const name = 'xiaozao-common'
export const inject = ['webServer']

const ROUTE_PREFIX = '/xiaozao-common'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const ASSETS_DIR = path.join(HERE, 'assets')
const MIME = Object.freeze({
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
})

const configNumber = (fallback, min, max, description) => Schema.number()
  .min(min)
  .max(max)
  .step(1)
  .default(fallback)
  .description(description)

const priceConfigSchema = (defaults, min, max, description) => Schema.object(Object.fromEntries(
  Object.entries(defaults).map(([id, value]) => [id, configNumber(value, min, max, `${description} · ${id}`)]),
)).default(defaults).description(description).volatile()

/** User-editable tunables. Volatile fields update in place and are read through live getters. */
export const Config = Schema.object({
  tokensPerTicket: configNumber(
    DEFAULT_KITCHEN_CONFIG.tokensPerTicket, 1, 10000000,
    '每多少有效 token 折 1 张鲸元券；立即生效，不追回已入账券。',
  ).volatile(),
  ingredientPrices: priceConfigSchema(DEFAULT_KITCHEN_CONFIG.ingredientPrices, 0, 1000000, '食材单价（鲸元券）'),
  outfitPrices: priceConfigSchema(DEFAULT_KITCHEN_CONFIG.outfitPrices, 0, 1000000, '服饰定价（鲸元券）'),
  recipeNeeds: Schema.object(Object.fromEntries(Object.entries(DEFAULT_KITCHEN_CONFIG.recipeNeeds).map(([recipeId, needs]) => [
    recipeId,
    Schema.object(Object.fromEntries(Object.entries(needs).map(([itemId, value]) => [
      itemId, configNumber(value, 0, 99, `${recipeId} · ${itemId} 用量`),
    ]))).default(needs),
  ]))).default(DEFAULT_KITCHEN_CONFIG.recipeNeeds).description('每张菜谱的食材用量').volatile(),
  lightSchedule: Schema.object(Object.fromEntries(Object.entries(DEFAULT_KITCHEN_CONFIG.lightSchedule).map(([id, value]) => [
    id, configNumber(value, 0, 23, `${id} 自动光线开始时刻（UTC+8 整点）`),
  ]))).default(DEFAULT_KITCHEN_CONFIG.lightSchedule).description('时间感知光线：清晨/白昼/黄昏/夜晚依次递增').volatile(),
})

/** Config arrives as volatile getters; deep-unwrap once per read so core gets plain JSON values. */
function unwrapLiveConfig(value, depth = 0) {
  if (depth > 6) return value
  if (value && typeof value === 'object' && typeof value.get === 'function') {
    return unwrapLiveConfig(value.get(), depth + 1)
  }
  if (Array.isArray(value)) return value.map(item => unwrapLiveConfig(item, depth + 1))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, unwrapLiveConfig(item, depth + 1)]))
  }
  return value
}

function sendJson(res, status, payload) {
  const body = `${JSON.stringify(payload)}\n`
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

async function readJsonBody(req, limit = 64 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw fail('请求太大。', 'XIAOZAO_REQUEST_TOO_LARGE', 413)
    chunks.push(chunk)
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  if (!text) return {}
  try { return JSON.parse(text) } catch { throw fail('请求不是有效的 JSON。', 'XIAOZAO_BAD_JSON', 400) }
}

function checkMutationOrigin(req) {
  const headers = req?.headers || {}
  if (String(headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') {
    throw fail('不接受跨站写操作。', 'XIAOZAO_ORIGIN_REJECTED', 403)
  }
  const origin = headers.origin
  if (!origin) return
  try {
    if (new URL(String(origin)).host !== String(headers.host || '')) {
      throw fail('不接受跨站写操作。', 'XIAOZAO_ORIGIN_REJECTED', 403)
    }
  } catch (error) {
    if (error?.code === 'XIAOZAO_ORIGIN_REJECTED') throw error
    throw fail('Origin 无效。', 'XIAOZAO_ORIGIN_REJECTED', 403)
  }
}

function safeAssetPath(pathname) {
  const marker = `${ROUTE_PREFIX}/asset/`
  if (!pathname.startsWith(marker)) return null
  let rel
  try { rel = decodeURIComponent(pathname.slice(marker.length)) } catch { return null }
  if (!rel || rel.includes('\\') || rel.startsWith('/') || !/^[a-zA-Z0-9_./-]+$/.test(rel)) return null
  const full = path.resolve(ASSETS_DIR, rel)
  if (!full.startsWith(ASSETS_DIR + path.sep)) return null
  return full
}

export function apply(ctx, config = {}) {
  const kitchen = createKitchen({ config: () => unwrapLiveConfig(config) })
  let disposed = false

  // Usage comes from DSH's own session log events; nothing is sent to the network.
  if (typeof ctx.on === 'function') {
    const off = ctx.on('session/event', (session, event) => {
      if (disposed) return
      try {
        kitchen.processSessionEvent(session, event)
      } catch (error) {
        console.error('[xiaozao-common] session event handling failed:', error?.message || error)
      }
    })
    if (typeof off === 'function') ctx.effect(() => off, 'xiaozao-common: session event listener')
  }

  // A served meal becomes one native, durable user-role context message in the
  // first later step that carries a real owner message. No AGENTS.md involved.
  if (typeof ctx.on === 'function') {
    const offStep = ctx.on('agent/pre-step', async (payload, next) => {
      const decision = await next()
      if (disposed || !decision || decision.kind !== 'enter') return decision
      try {
        const messages = Array.isArray(decision.messages) ? decision.messages : []
        const ownerIndex = messages.findIndex(message => message?.role === 'user' && message?.source?.kind === 'user')
        if (ownerIndex < 0) return decision
        const feedback = kitchen.takePendingFeedbackMessage()
        if (!feedback) return decision
        return {
          ...decision,
          messages: [...messages.slice(0, ownerIndex), feedback, ...messages.slice(ownerIndex)],
        }
      } catch (error) {
        console.error('[xiaozao-common] feeding feedback injection failed:', error?.message || error)
        return decision
      }
    })
    if (typeof offStep === 'function') ctx.effect(() => offStep, 'xiaozao-common: one-shot feeding feedback')
  }

  async function handleRoute(req, res) {
    const url = new URL(req.url || '/', 'http://xiaozao-common.invalid')
    const pathname = url.pathname
    try {
      if (pathname === `${ROUTE_PREFIX}/api/bootstrap`) {
        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, error: '只支持 GET。' })
          return
        }
        sendJson(res, 200, kitchen.getBootstrap())
        return
      }

      if (pathname === `${ROUTE_PREFIX}/api/action`) {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: '只支持 POST。' })
          return
        }
        checkMutationOrigin(req)
        const body = await readJsonBody(req)
        sendJson(res, 200, kitchen.performAction(body))
        return
      }

      if (pathname === `${ROUTE_PREFIX}/api/config`) {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: '只支持 POST。' })
          return
        }
        checkMutationOrigin(req)
        const candidate = normalizeKitchenConfig(await readJsonBody(req))
        const editor = ctx.get('configEditor')
        const entry = ctx.fiber?.entry
        if (!editor || !entry) {
          throw fail('当前 profile 没有可用的配置编辑器，设置无法保存。', 'XIAOZAO_CONFIG_EDITOR_UNAVAILABLE', 503)
        }
        await editor.edit(entry, current => ({ ...current, ...candidate }))
        sendJson(res, 200, { ...kitchen.getBootstrap(), configSaved: true })
        return
      }

      if (pathname.startsWith(`${ROUTE_PREFIX}/asset/`)) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          sendJson(res, 405, { ok: false, error: '只支持 GET。' })
          return
        }
        const file = safeAssetPath(pathname)
        const type = file ? MIME[path.extname(file).toLowerCase()] : undefined
        if (!file || !type) {
          sendJson(res, 404, { ok: false, error: '素材不存在。' })
          return
        }
        let data
        try { data = fs.readFileSync(file) } catch { sendJson(res, 404, { ok: false, error: '素材不存在。' }); return }
        res.writeHead(200, {
          'content-type': type,
          'content-length': data.length,
          'cache-control': 'private, max-age=3600',
          'x-content-type-options': 'nosniff',
        })
        res.end(req.method === 'HEAD' ? undefined : data)
        return
      }

      sendJson(res, 404, { ok: false, error: '没有这个接口。' })
    } catch (error) {
      const status = Number(error?.status || error?.statusCode) || 500
      if (status >= 500) console.error('[xiaozao-common] route failed:', error)
      if (!res.headersSent) {
        sendJson(res, status, {
          ok: false,
          code: error?.code || 'XIAOZAO_INTERNAL_ERROR',
          error: error?.message || String(error),
        })
      } else {
        try { res.end() } catch { /* ignore */ }
      }
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE_PREFIX,
    auth: 'required',
    handler: handleRoute,
  }), 'xiaozao-common: web routes')

  ctx.effect(() => () => {
    disposed = true
  }, 'xiaozao-common: dispose')
  console.log('[xiaozao-common] registered: /xiaozao-common (static assets + api)')
}
