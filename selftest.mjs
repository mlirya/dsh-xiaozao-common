// 小灶·通用版 self-test. All state is written under fresh temp directories.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  autoLightAt, createKitchen, DEFAULT_KITCHEN_CONFIG, extractUsageSample, lightingView,
  normalizeKitchenConfig, OUTFITS, TOKENS_PER_TICKET,
} from './kitchen-core.js'
import { FEED_REACTIONS, OUTFIT_COPY, QUIET_LINES, RECIPE_COPY, SHOP_NOTES } from './flavor.js'
import { apply, Config, inject, name as pluginName } from './index.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const LOCAL_12 = Date.UTC(2026, 11, 20, 4, 0, 0) // 2026-12-20 12:00 UTC+8
const local = (day, hour, minute = 0) => Date.UTC(2026, 11, day, hour, minute) - 8 * 60 * 60 * 1000
const tmpDirs = []
function tempHome(label) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `xiaozao-common-${label}-`))
  tmpDirs.push(dir)
  return dir
}
function usageEvent(turn, step, input, output, at = LOCAL_12) {
  return {
    type: 'assistant/message', seq: turn * 10 + step, time: at,
    data: { turn, step, usage: { inputTokens: input, outputTokens: output, cacheReadTokens: 999999, cacheWriteTokens: 888888 } },
  }
}

// 1. A fresh state has only the generic economy and cooking fields.
const tmp = tempHome('main')
const sentinel = '# keep me\n\nNo plugin may edit this file.\n'
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), sentinel, 'utf8')
let clock = LOCAL_12
const kitchen = createKitchen({ baseHome: tmp, now: () => clock })
let boot = kitchen.getBootstrap()
assert.equal(boot.ok, true)
assert.equal(boot.revision, 0)
assert.equal(boot.wallet.balance, 1000)
assert.equal(boot.catalog.ingredients.length, 4)
assert.equal(boot.catalog.recipes.length, 4)
assert.equal(boot.catalog.qualities.length, 4)
assert.ok(!('feedback' in boot) && !('lookFeedback' in boot))
assert.ok(!('accessories' in boot.catalog))
assert.equal(boot.catalog.outfits.length, 11)
assert.equal(boot.appearance.outfit, 'default')
assert.equal(boot.appearance.showHeadwear, true)
assert.equal(Object.keys(boot.catalog.quips || {}).length, 5)
assert.equal(kitchen.paths.stateFile, path.join(tmp, 'xiaozao-common', 'state.json'))
assert.equal(kitchen.paths.agentsFile, undefined)
assert.deepEqual(kitchen.readState(clock).feedback, { pending: [], lastDeliveredAt: null })
console.log('ok: fresh state exposes only generic wallet, ingredients, recipes and meal log')

// 2. Native usage is counted without cached tokens; duplicate samples are ignored.
clock += 5000
const firstSample = extractUsageSample({ id: 'test-session' }, usageEvent(1, 1, 600, 500, clock))
assert.equal(firstSample.effectiveTokens, 1100)
assert.equal(firstSample.inputTokens, 600)
assert.equal(firstSample.outputTokens, 500)
assert.equal(firstSample.cacheReadTokens, 999999)
assert.equal(firstSample.cacheWriteTokens, 888888)
assert.equal(firstSample.totalTokens, 1889987, 'missing totalTokens falls back to sum of the four reported fields')
kitchen.processSessionEvent({ id: 'test-session' }, usageEvent(1, 1, 600, 500, clock))
boot = kitchen.getBootstrap()
assert.equal(boot.wallet.todayEffectiveTokens, 1100)
assert.equal(boot.wallet.balance, 1001)
assert.equal(boot.wallet.tokensPerTicket, TOKENS_PER_TICKET)
assert.equal(boot.wallet.tokensToNextTicket, 900)
assert.deepEqual(boot.quota.today, {
  apiRequests: 1, detailedRequests: 1, effectiveTokens: 1100,
  inputTokens: 600, outputTokens: 500, cacheReadTokens: 999999, cacheWriteTokens: 888888, totalTokens: 1889987,
})
assert.deepEqual(boot.quota.totals, boot.quota.today)
const beforeDuplicate = kitchen.readState(clock).wallet.balance
kitchen.processSessionEvent({ id: 'test-session' }, usageEvent(1, 1, 600, 500, clock))
boot = kitchen.getBootstrap()
assert.equal(boot.wallet.balance, beforeDuplicate)
assert.equal(boot.quota.today.apiRequests, 1, 'repeated usage samples are not counted as new API requests')
assert.equal(boot.quota.totals.detailedRequests, 1)
console.log('ok: effective usage adds vouchers once; quota counts unique requests and stores raw token detail')

// 3. Default shop → cook → serve loop, idempotency, note and meal log.
let out = kitchen.performAction({ action: 'buy', itemId: 'rice', requestId: 'buy-rice-1' })
assert.equal(out.purchase.cost, 30)
assert.equal(out.wallet.balance, 971)
assert.equal(out.inventory.rice, 1)
const duplicateBuy = kitchen.performAction({ action: 'buy', itemId: 'rice', requestId: 'buy-rice-1' })
assert.equal(duplicateBuy.duplicate, true)
assert.equal(duplicateBuy.wallet.balance, 971)
assert.equal(duplicateBuy.inventory.rice, 1)

out = kitchen.performAction({ action: 'cook', recipeId: 'white_rice', position: 52, requestId: 'cook-rice-1' })
assert.equal(out.cook.quality, 'perfect')
assert.equal(out.inventory.rice, 0)
assert.equal(out.dishes.white_rice.perfect, 1)

out = kitchen.performAction({ action: 'serve', dishId: 'white_rice', quality: 'perfect', note: '写完这一章\r\n犒劳自己', requestId: 'serve-rice-1' })
assert.equal(out.serve.record.dishName, '白米饭')
assert.equal(out.serve.record.qualityName, '完美')
assert.equal(out.serve.record.note, '写完这一章 犒劳自己')
assert.ok(typeof out.serve.reaction === 'string' && out.serve.reaction.length >= 10)
assert.equal(out.dishes.white_rice.perfect, 0)
assert.equal(out.mealLog.length, 1)
assert.equal(out.mealLog[0].id, out.serve.record.id)
assert.equal(kitchen.readState(clock).feedback.pending.length, 1, 'serving queues one pending feedback record')
const duplicateServe = kitchen.performAction({ action: 'serve', dishId: 'white_rice', quality: 'perfect', requestId: 'serve-rice-1' })
assert.equal(duplicateServe.duplicate, true)
assert.equal(duplicateServe.mealLog.length, 1)
assert.equal(kitchen.readState(clock).mealLog.length, 1)
assert.equal(kitchen.readState(clock).feedback.pending.length, 1, 'a duplicate request must not queue the meal twice')
const queuedFeedback = kitchen.readState(clock).feedback
assert.equal(queuedFeedback.pending[0].id, out.serve.record.id)
assert.equal(queuedFeedback.pending[0].dishName, '白米饭')
assert.equal(queuedFeedback.pending[0].qualityName, '完美')
assert.equal(queuedFeedback.pending[0].note, '写完这一章 犒劳自己')
const feedbackMessage = kitchen.takePendingFeedbackMessage()
assert.equal(feedbackMessage.role, 'user')
assert.equal(feedbackMessage.source.kind, 'xiaozao-common-feed')
assert.equal(feedbackMessage.source.form, 'notice')
assert.ok(feedbackMessage.source.summary.includes('白米饭'))
assert.ok(feedbackMessage.content[0].text.includes('一次性投喂便签'))
assert.ok(feedbackMessage.content[0].text.includes('白米饭'))
assert.ok(feedbackMessage.content[0].text.includes('火候：完美'))
assert.ok(feedbackMessage.content[0].text.includes('备注：写完这一章 犒劳自己'))
assert.equal(kitchen.takePendingFeedbackMessage(), null, 'feedback context is consumed once')
assert.equal(kitchen.readState(clock).feedback.pending.length, 0)
assert.equal(typeof kitchen.readState(clock).feedback.lastDeliveredAt, 'string')
assert.equal(kitchen.readState(clock).version, 2)
assert.equal(fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8'), sentinel, 'AGENTS.md must never be modified')
assert.equal(fs.existsSync(path.join(tmp, 'AGENTS.md.xiaozao-tmp')), false)
console.log('ok: buy → cook → serve consumes stock, records one meal, queues one-shot native feedback and leaves AGENTS.md untouched')

// 4. Bad input and insufficient stock never change the state.
const stateBefore = fs.readFileSync(kitchen.paths.stateFile, 'utf8')
assert.throws(() => kitchen.performAction({ action: 'buy', itemId: 'egg', qty: 999 }), e => e.code === 'XIAOZAO_INSUFFICIENT_FUNDS')
assert.throws(() => kitchen.performAction({ action: 'cook', recipeId: 'white_rice', position: 52 }), e => e.code === 'XIAOZAO_NO_INGREDIENTS')
assert.throws(() => kitchen.performAction({ action: 'serve', dishId: 'white_rice', quality: 'perfect' }), e => e.code === 'XIAOZAO_NO_DISH')
assert.throws(() => kitchen.performAction({ action: 'feed' }), e => e.code === 'XIAOZAO_UNKNOWN_ACTION')
assert.equal(fs.readFileSync(kitchen.paths.stateFile, 'utf8'), stateBefore)
console.log('ok: invalid, legacy and insufficient-stock actions do not touch the state')

// 5. Config defaults and custom rate/price/recipe/lighting drive real actions.
assert.deepEqual(Object.keys(Config.dict).sort(), ['ingredientPrices', 'lightSchedule', 'outfitPrices', 'recipeNeeds', 'tokensPerTicket'].sort())
assert.equal(pluginName, 'xiaozao-common')
assert.deepEqual(inject, ['webServer'])
assert.ok(!('accessoryPrices' in DEFAULT_KITCHEN_CONFIG) && 'outfitPrices' in DEFAULT_KITCHEN_CONFIG)
for (const bad of [
  { tokensPerTicket: 0 }, { tokensPerTicket: 10000001 }, { ingredientPrices: { rice: -1 } },
  { outfitPrices: { C01_kitchen_apron: -1 } },
  { recipeNeeds: { white_rice: { rice: 100 } } },
  { lightSchedule: { morning: 10, day: 10, sunset: 16, night: 19 } },
  { lightSchedule: { morning: 20, day: 10, sunset: 16, night: 19 } },
]) {
  assert.throws(() => normalizeKitchenConfig(bad), e => e.code === 'XIAOZAO_BAD_CONFIG', JSON.stringify(bad))
}

const cfg = createKitchen({
  baseHome: tempHome('config'), now: () => clock,
  config: {
    tokensPerTicket: 200,
    ingredientPrices: { rice: 5 },
    recipeNeeds: { white_rice: { rice: 2 } },
    lightSchedule: { morning: 6, day: 11, sunset: 17, night: 20 },
  },
})
let cb = cfg.getBootstrap()
assert.equal(cb.config.tokensPerTicket, 200)
assert.equal(cb.config.ingredientPrices.rice, 5)
assert.equal(cb.config.ingredientPrices.egg, DEFAULT_KITCHEN_CONFIG.ingredientPrices.egg)
assert.deepEqual(cb.config.recipeNeeds.white_rice, { rice: 2, nori: 0, egg: 0, bonito: 0 })
assert.equal(cb.lighting.schedule[0].fromHour, 6)
assert.equal(cb.lighting.current, 'day')
out = cfg.performAction({ action: 'buy', itemId: 'rice', qty: 2, requestId: 'cfg-buy' })
assert.equal(out.purchase.cost, 10)
assert.equal(out.wallet.balance, 990)
out = cfg.performAction({ action: 'cook', recipeId: 'white_rice', position: 70, requestId: 'cfg-cook' })
assert.equal(out.inventory.rice, 0)
assert.equal(out.cook.quality, 'crust')
assert.equal(out.dishes.white_rice.crust, 1)
console.log('ok: validated config drives real prices, recipe amounts, lighting and cooking')

// 6. Time-aware lighting boundaries and the next-change timestamp.
assert.equal(autoLightAt(local(20, 5), [{ id: 'morning', fromHour: 5 }, { id: 'day', fromHour: 10 }, { id: 'sunset', fromHour: 16 }, { id: 'night', fromHour: 19 }]), 'morning')
let lv = lightingView(local(20, 9, 59))
assert.equal(lv.current, 'morning')
assert.equal(lv.next, 'day')
assert.equal(lv.nextChangeAt, local(20, 10))
assert.equal(lv.localTime, '09:59')
lv = lightingView(local(20, 23) + 30 * 60000)
assert.equal(lv.current, 'night')
assert.equal(lv.next, 'morning')
assert.equal(lv.nextChangeAt, local(21, 5))
console.log('ok: UTC+8 lighting periods and exact next boundary are correct')

// 7. Real Host apply() wires only usage events and the distinct route/prefix.
const applyHome = tempHome('apply')
const oldHome = process.env.DSH_HOME
process.env.DSH_HOME = applyHome
try {
  const listeners = new Map()
  const routes = []
  const disposers = []
  const ctx = {
    on(name, handler) { listeners.set(name, handler); return () => {} },
    effect(fn) { const off = fn(); if (typeof off === 'function') disposers.push(off) },
    webServer: { register(route) { routes.push(route); return () => {} } },
    get() { return undefined },
    fiber: { entry: {} },
  }
  apply(ctx, {})
  assert.deepEqual([...listeners.keys()].sort(), ['agent/pre-step', 'session/event'])
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/xiaozao-common')
  assert.equal(routes[0].kind, 'prefix')
  assert.equal(routes[0].auth, 'required')
  listeners.get('session/event')({ id: 'apply-session' }, usageEvent(1, 1, 500, 500, clock))
  const appliedKitchen = createKitchen({ baseHome: applyHome, now: () => clock })
  assert.equal(appliedKitchen.getBootstrap().wallet.balance, 1001)
  const appliedState = appliedKitchen.readState(clock)
  const appliedSample = appliedState.usage.days['2026-12-20']['s:apply-session:t1:p1']
  assert.equal(appliedSample.effectiveTokens, 1000)
  assert.equal(appliedSample.detailed, true)
  assert.equal(appliedSample.inputTokens, 500)
  assert.equal(appliedSample.outputTokens, 500)

  // A pending cooking feedback is attached to the next real owner message as a native user-role context message.
  appliedKitchen.performAction({ action: 'buy', itemId: 'rice', requestId: 'apply-feedback-buy' })
  appliedKitchen.performAction({ action: 'cook', recipeId: 'white_rice', position: 52, requestId: 'apply-feedback-cook' })
  appliedKitchen.performAction({ action: 'serve', dishId: 'white_rice', quality: 'perfect', requestId: 'apply-feedback-serve' })
  assert.equal(appliedKitchen.readState(clock).feedback.pending.length, 1)
  assert.equal(fs.existsSync(path.join(applyHome, 'AGENTS.md')), false, 'no AGENTS.md exists in this fresh home')
  const preStep = listeners.get('agent/pre-step')
  const ownerMessage = { id: 'owner-message-1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '今天也辛苦啦' }] }
  const nonOwnerDecision = { kind: 'enter', messages: [{ role: 'user', source: { kind: 'runtime-context' }, content: [{ type: 'text', text: 'runtime' }] }] }
  const keptDecision = await preStep({}, async () => nonOwnerDecision)
  assert.equal(keptDecision, nonOwnerDecision, 'steps without a real owner message must not consume feedback')
  assert.equal(appliedKitchen.readState(clock).feedback.pending.length, 1)
  const ownerDecision = { kind: 'enter', messages: [ownerMessage], startsRequestSeries: true }
  const injectedDecision = await preStep({ agent: { id: 'apply-session' } }, async () => ownerDecision)
  assert.equal(injectedDecision.startsRequestSeries, true, 'rewriting must preserve startsRequestSeries')
  assert.equal(injectedDecision.messages.length, 2)
  assert.equal(injectedDecision.messages[1], ownerMessage)
  assert.equal(injectedDecision.messages[0].role, 'user')
  assert.equal(injectedDecision.messages[0].source.kind, 'xiaozao-common-feed')
  assert.equal(injectedDecision.messages[0].source.form, 'notice')
  assert.ok(injectedDecision.messages[0].content[0].text.includes('白米饭'))
  assert.equal(appliedKitchen.readState(clock).feedback.pending.length, 0, 'the native listener clears the pending queue after injection')
  assert.equal(typeof appliedKitchen.readState(clock).feedback.lastDeliveredAt, 'string')
  const emptySecondDecision = { kind: 'enter', messages: [ownerMessage] }
  const afterFeedback = await preStep({}, async () => emptySecondDecision)
  assert.equal(afterFeedback, emptySecondDecision, 'a later real message receives no second copy')
  assert.equal(fs.existsSync(path.join(applyHome, 'AGENTS.md')), false, 'feedback injection still never creates AGENTS.md')
  for (const off of disposers) off()
} finally {
  if (oldHome == null) delete process.env.DSH_HOME
  else process.env.DSH_HOME = oldHome
}
console.log('ok: apply() records usage and injects one-shot feed feedback from agent/pre-step without AGENTS.md or llm/stream')

// 8. Quota observatory: migrate a numeric v1 ledger, track detailed v2 samples,
//    correct revised samples without double-counting, and keep lifetime totals after pruning.
const quotaHome = tempHome('quota')
const quotaStart = local(20, 10)
let quotaClock = quotaStart
const quotaStateDir = path.join(quotaHome, 'xiaozao-common')
fs.mkdirSync(quotaStateDir, { recursive: true })
fs.writeFileSync(path.join(quotaHome, 'AGENTS.md'), '# quota sentinel\n', 'utf8')
fs.writeFileSync(path.join(quotaStateDir, 'state.json'), JSON.stringify({
  version: 1, revision: 5, createdAt: new Date(quotaStart - 86400000).toISOString(), updatedAt: new Date(quotaStart - 60000).toISOString(),
  wallet: { balance: 1000, earnedTotal: 1000, spentTotal: 0, syncedDay: '2026-12-20', syncedEffectiveTokensToday: 0 },
  usage: { days: {
    '2026-12-19': { 's:old:t1:p1': 600, 's:old:t1:p2': 200 },
    '2026-12-20': { 's:old:t2:p1': 300 },
  } },
  inventory: { rice: 0, nori: 0, egg: 0, bonito: 0 },
  mealLog: [], recentActions: [],
}), 'utf8')
const quotaKitchen = createKitchen({ baseHome: quotaHome, now: () => quotaClock })
let qb = quotaKitchen.getBootstrap()
assert.equal(quotaKitchen.readState().version, 2)
assert.deepEqual(quotaKitchen.readState().feedback, { pending: [], lastDeliveredAt: null }, 'legacy states gain an empty feedback queue')
assert.equal(qb.quota.today.apiRequests, 1)
assert.equal(qb.quota.today.effectiveTokens, 300)
assert.equal(qb.quota.today.detailedRequests, 0)
assert.deepEqual(qb.quota.totals, {
  apiRequests: 3, detailedRequests: 0, effectiveTokens: 1100,
  inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, totalTokens: 0,
}, 'legacy numeric samples seed requests/effective tokens without inventing a breakdown')
assert.deepEqual(qb.quota.days.map(day => [day.date, day.apiRequests, day.effectiveTokens]), [
  ['2026-12-19', 2, 800], ['2026-12-20', 1, 300],
])

const quotaUsage = (turn, step, input, output, cacheRead, cacheWrite, total, at = quotaClock) => ({
  type: 'assistant/message', seq: 900 + turn * 10 + step, time: at,
  data: { turn, step, usage: { inputTokens: input, outputTokens: output, cacheReadTokens: cacheRead, cacheWriteTokens: cacheWrite, totalTokens: total } },
})
quotaKitchen.processSessionEvent({ id: 's:quota' }, quotaUsage(3, 1, 100, 50, 1000, 25, 1175))
qb = quotaKitchen.getBootstrap()
assert.equal(qb.quota.today.apiRequests, 2)
assert.equal(qb.quota.today.detailedRequests, 1)
assert.equal(qb.quota.today.effectiveTokens, 450)
assert.equal(qb.quota.today.inputTokens, 100)
assert.equal(qb.quota.today.outputTokens, 50)
assert.equal(qb.quota.today.cacheReadTokens, 1000)
assert.equal(qb.quota.today.cacheWriteTokens, 25)
assert.equal(qb.quota.today.totalTokens, 1175)
assert.deepEqual(qb.quota.totals, {
  apiRequests: 4, detailedRequests: 1, effectiveTokens: 1250,
  inputTokens: 100, outputTokens: 50, cacheReadTokens: 1000, cacheWriteTokens: 25, totalTokens: 1175,
})
assert.equal(fs.readFileSync(path.join(quotaHome, 'AGENTS.md'), 'utf8'), '# quota sentinel\n')

// If a stale listener briefly writes ledger samples without updating telemetry during a reload,
// the next read repairs the missed lifetime increments from the retained ledger.
const driftedQuotaState = JSON.parse(fs.readFileSync(path.join(quotaStateDir, 'state.json'), 'utf8'))
driftedQuotaState.telemetry.totals.apiRequests -= 1
driftedQuotaState.telemetry.totals.effectiveTokens -= 150
fs.writeFileSync(path.join(quotaStateDir, 'state.json'), JSON.stringify(driftedQuotaState, null, 2), 'utf8')
qb = quotaKitchen.getBootstrap()
assert.equal(qb.quota.totals.apiRequests, 4, 'reconciliation restores a missed request increment')
assert.equal(qb.quota.totals.effectiveTokens, 1250, 'reconciliation restores missed effective tokens')
assert.equal(quotaKitchen.readState().telemetry.totals.apiRequests, 4, 'reconciled lifetime totals are persisted')

quotaKitchen.processSessionEvent({ id: 's:quota' }, quotaUsage(3, 1, 120, 60, 980, 25, 1185))
qb = quotaKitchen.getBootstrap()
assert.equal(qb.quota.today.apiRequests, 2, 'revising the same session/turn/step does not add a request')
assert.equal(qb.quota.today.detailedRequests, 1)
assert.equal(qb.quota.today.effectiveTokens, 480)
assert.equal(qb.quota.today.inputTokens, 120)
assert.equal(qb.quota.today.outputTokens, 60)
assert.equal(qb.quota.today.cacheReadTokens, 980)
assert.equal(qb.quota.today.totalTokens, 1185)
assert.equal(qb.quota.totals.effectiveTokens, 1280)
quotaKitchen.processSessionEvent({ id: 's:quota' }, quotaUsage(3, 1, 120, 60, 980, 25, 1185))
qb = quotaKitchen.getBootstrap()
assert.equal(qb.quota.totals.apiRequests, 4)
assert.equal(qb.quota.totals.totalTokens, 1185)

quotaClock += 24 * 3600 * 1000
quotaKitchen.processSessionEvent({ id: 's:quota' }, quotaUsage(4, 1, 10, 5, 100, 1, 116))
qb = quotaKitchen.getBootstrap()
assert.deepEqual(qb.quota.days.map(day => day.date), ['2026-12-19', '2026-12-20', '2026-12-21'])
quotaClock += 24 * 3600 * 1000
quotaKitchen.processSessionEvent({ id: 's:quota' }, quotaUsage(5, 1, 20, 10, 200, 2, 232))
qb = quotaKitchen.getBootstrap()
assert.deepEqual(qb.quota.days.map(day => day.date), ['2026-12-20', '2026-12-21', '2026-12-22'])
assert.equal(qb.quota.totals.apiRequests, 6)
assert.equal(qb.quota.totals.detailedRequests, 3)
assert.equal(qb.quota.totals.effectiveTokens, 1325)
assert.equal(qb.quota.totals.inputTokens, 150)
assert.equal(qb.quota.totals.outputTokens, 75)
assert.equal(qb.quota.totals.cacheReadTokens, 1280)
assert.equal(qb.quota.totals.cacheWriteTokens, 28)
assert.equal(qb.quota.totals.totalTokens, 1533)
assert.equal(qb.quota.days.reduce((sum, day) => sum + day.effectiveTokens, 0), 525)
assert.equal(fs.readFileSync(path.join(quotaHome, 'AGENTS.md'), 'utf8'), '# quota sentinel\n')
console.log('ok: quota observatory migrates v1 counts, records raw token detail, corrects revisions and keeps lifetime totals after pruning')

// 9. Universal Live2D assets, C01-C10 outfit assets, 121-line flavor + outfit copy, and static fallbacks exist;
//    no paid hairpins, AGENTS.md writes, or llm/stream prompts exist.
assert.equal(fs.existsSync(path.join(HERE, 'assets/hairpins')), false, 'assets/hairpins should not exist')
const allFlavorLines = [
  ...Object.values(SHOP_NOTES),
  ...Object.values(RECIPE_COPY).flatMap(r => [r.desc, r.watch, ...Object.values(r.verdicts)]),
  ...Object.values(FEED_REACTIONS).flatMap(byQ => Object.values(byQ).flat()),
  ...Object.values(QUIET_LINES).flatMap(byTab => Object.values(byTab).flat()),
]
assert.equal(allFlavorLines.length, 121)
assert.equal(new Set(allFlavorLines).size, 121, 'all 121 flavor lines must be unique')
assert.ok(allFlavorLines.every(line => typeof line === 'string' && line.length >= 10 && line.length <= 90 && !line.includes('铁盆')), 'all flavor lines must match length & universal persona')
assert.equal(Object.keys(OUTFIT_COPY).length, 11)
for (const copy of Object.values(OUTFIT_COPY)) {
  const joined = [copy.styleTag, copy.desc, copy.keeperNote, copy.wearLine].join('\n')
  assert.ok(!joined.includes('铁盆'), 'outfit copy must fit universal persona')
}
const l2dMetaPath = path.join(HERE, 'assets', 'live2d-runtime', 'meta.json')
assert.equal(fs.existsSync(l2dMetaPath), true, 'live2d-runtime/meta.json should exist')
const l2dMeta = JSON.parse(fs.readFileSync(l2dMetaPath, 'utf8'))
assert.equal(l2dMeta.width, 864)
assert.equal(l2dMeta.height, 1152)
assert.equal(Object.keys(l2dMeta.layers || {}).length, 34)
assert.equal(Object.keys(l2dMeta.expressions || {}).length, 6)
for (const layerName of Object.keys(l2dMeta.layers)) {
  const data = fs.readFileSync(path.join(HERE, 'assets', 'live2d-runtime', `${layerName}.png`))
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `live2d-runtime/${layerName}.png should be a PNG`)
}
for (const exprName of Object.keys(l2dMeta.expressions)) {
  const data = fs.readFileSync(path.join(HERE, 'assets', 'live2d-runtime', `${exprName}.png`))
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `live2d-runtime/${exprName}.png should be a PNG`)
}
assert.equal(OUTFITS.length, 11)
assert.equal(
  fs.readFileSync(path.join(HERE, 'assets', 'outfits', 'common', 'hair_crown_no_hb_patch.png')).subarray(0, 8).toString('hex'),
  '89504e470d0a1a0a',
  'hair_crown_no_hb_patch.png should be a PNG',
)
for (const outfit of OUTFITS.filter(item => item.sellable)) {
  for (const rel of [outfit.icon, outfit.body, outfit.headwear].filter(Boolean)) {
    const data = fs.readFileSync(path.join(HERE, 'assets', rel))
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${rel} should be a PNG`)
  }
}
for (const fallback of [
  'E00_default.png', 'E01_happy_blink.png', 'E02_shy_blush.png',
  'E03_surprised.png', 'E04_pout_hungry.png', 'E05_sleepy.png', 'E06_sparkle_excited.png',
]) {
  const data = fs.readFileSync(path.join(HERE, 'assets', 'char', fallback))
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `char/${fallback} should be a PNG`)
}
const sources = ['client.js', 'index.js', 'kitchen-core.js']
  .map(rel => fs.readFileSync(path.join(HERE, rel), 'utf8')).join('\n')
for (const forbidden of [
  'FEIYU_', 'FEIYU_KITCHEN_', '@local/feiyu-kitchen', '/feiyu-kitchen',
  'llm/stream', 'hairpins', 'accessories', 'ironBasin', '铁盆',
]) {
  assert.equal(sources.includes(forbidden), false, `unexpected legacy source token: ${forbidden}`)
}
for (const needed of [
  'bg/room-morning.png', 'bg/room-day.png', 'bg/room-sunset.png', 'bg/room-night.png', 'bg/room-rainy.png',
  'bg/kitchen-morning.png', 'bg/kitchen-day.png', 'bg/kitchen-sunset.png', 'bg/kitchen-night.png', 'bg/kitchen-rainy.png', 'bg/shelf.png',
  'food/item-rice.png', 'food/item-nori.png', 'food/item-egg.png', 'food/item-bonito.png',
  'food/dish-rice.png', 'food/dish-onigiri.png', 'food/dish-fried-rice.png', 'food/dish-bonito.png', 'food/dish-scorched.png',
  'fx/emblem.png', 'fx/pot.png', 'ui/tab-bag.png', 'ui/tab-shop.png', 'ui/tab-kitchen.png', 'ui/ticket.png', 'ui/token.png',
  'ui/stamp-perfect.png', 'ui/stamp-ok.png', 'ui/stamp-soft.png', 'ui/stamp-crust.png',
  'ui/flame-small.png', 'ui/flame-medium.png', 'ui/flame-high.png',
]) {
  const data = fs.readFileSync(path.join(HERE, 'assets', needed))
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${needed} should be a PNG`)
}
assert.equal(fs.existsSync(path.join(HERE, 'assets/fx/steam-soft.png')), false)
console.log('ok: universal Live2D (34 layers + 6 overlays + 7 fallbacks) and C01-C10 outfits (29 PNGs) verified')

// 10. Wardrobe & outfit shop actions work deterministically without touching AGENTS.md.
const outfitHome = tempHome('outfits')
const outfitSentinel = '# outfit sentinel\n'
fs.writeFileSync(path.join(outfitHome, 'AGENTS.md'), outfitSentinel, 'utf8')
let outfitConfig = { outfitPrices: { C01_kitchen_apron: 120, C10_fairy_concert: 2000 } }
const outfitKitchen = createKitchen({ baseHome: outfitHome, now: () => LOCAL_12, config: () => outfitConfig })
let ob = outfitKitchen.getBootstrap()
assert.equal(ob.appearance.outfit, 'default')
assert.equal(ob.appearance.showHeadwear, true)
assert.equal(ob.catalog.outfits.length, 11)
assert.equal(ob.catalog.outfits.find(item => item.id === 'C01_kitchen_apron').price, 120)

assert.throws(() => outfitKitchen.performAction({ action: 'equipOutfit', outfitId: 'C01_kitchen_apron' }), /还没有/)
assert.throws(() => outfitKitchen.performAction({ action: 'buyOutfit', outfitId: 'C10_fairy_concert' }), /不足/)

const boughtC01 = outfitKitchen.performAction({ action: 'buyOutfit', outfitId: 'C01_kitchen_apron', requestId: 'req-buy-c01' })
assert.equal(boughtC01.wallet.balance, 880)
assert.deepEqual(boughtC01.appearance.ownedOutfits, ['C01_kitchen_apron'])
const dupBuyC01 = outfitKitchen.performAction({ action: 'buyOutfit', outfitId: 'C01_kitchen_apron', requestId: 'req-buy-c01' })
assert.equal(dupBuyC01.duplicate, true)
assert.equal(dupBuyC01.wallet.balance, 880)
assert.throws(() => outfitKitchen.performAction({ action: 'buyOutfit', outfitId: 'C01_kitchen_apron' }), /衣橱里已经有/)

const equippedC01 = outfitKitchen.performAction({ action: 'equipOutfit', outfitId: 'C01_kitchen_apron' })
assert.equal(equippedC01.appearance.outfit, 'C01_kitchen_apron')
assert.equal(equippedC01.appearance.hasHeadwear, true)
assert.ok(equippedC01.outfitEquip.wearLine.length > 0)

assert.throws(() => outfitKitchen.performAction({ action: 'setHeadwear', show: 'yes' }), /无效/)
const hidHw = outfitKitchen.performAction({ action: 'setHeadwear', show: false })
assert.equal(hidHw.appearance.showHeadwear, false)
const backDefault = outfitKitchen.performAction({ action: 'equipOutfit', outfitId: 'default' })
assert.equal(backDefault.appearance.outfit, 'default')
assert.equal(backDefault.appearance.hasHeadwear, false)
assert.equal(fs.readFileSync(path.join(outfitHome, 'AGENTS.md'), 'utf8'), outfitSentinel)
console.log('ok: outfit purchase, idempotency, equipping, and headwear toggle verified without writing AGENTS.md')

for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true })
console.log('ALL PASS')
