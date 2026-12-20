/**
 * 小灶·通用版 · 状态与规则
 *
 * 独立、确定性、无模型调用：
 *   DSH 原生有效 token（未缓存输入 + 输出） -> 鲸元券 -> 商店（食材/服饰） -> 背包/衣橱 -> 厨房 -> 用餐记录
 *
 * 本版不读写 AGENTS.md，不挂载模型流钩子；携带普板大肥鱼通用立绘、C01–C10 换装图层与纯本地台词反馈。
 * 投喂反馈保存在 state.feedback，由 Host 的 agent/pre-step 监听器作为一次性上下文并入下一条真实用户消息。
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { randomUUID } from 'node:crypto'
import { OUTFIT_COPY, pickReaction, QUIET_LINES, RECIPE_COPY, SHOP_NOTES } from './flavor.js'

export const TOKENS_PER_TICKET = 1000
export const WELCOME_TICKETS = 1000
const STATE_VERSION = 2
const TIME_ZONE_OFFSET_MS = 8 * 60 * 60 * 1000
const MAX_PENDING_FEEDBACK = 24

// 时间感知只负责背景装饰：按 UTC+8 日界线自动选清晨/白昼/黄昏/夜晚。
// 雨天不能从时间推断，只能手动选择，不参与自动轮换。
export const LIGHT_AUTO_SCHEDULE = Object.freeze([
  Object.freeze({ id: 'morning', fromHour: 5 }),
  Object.freeze({ id: 'day', fromHour: 10 }),
  Object.freeze({ id: 'sunset', fromHour: 16 }),
  Object.freeze({ id: 'night', fromHour: 19 }),
])

function zonedParts(at) {
  const d = new Date(Number(at) + TIME_ZONE_OFFSET_MS)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  }
}

export function autoLightAt(at = Date.now(), schedule = LIGHT_AUTO_SCHEDULE) {
  const { hour } = zonedParts(at)
  let current = 'night'
  for (const period of schedule) {
    if (hour >= period.fromHour) current = period.id
  }
  return current
}

/** Bootstrap view of the local kitchen clock: current period and the next exact boundary. */
export function lightingView(at = Date.now(), schedule = LIGHT_AUTO_SCHEDULE) {
  const value = Number.isFinite(Number(at)) ? Number(at) : Date.now()
  const parts = zonedParts(value)
  let currentIndex = schedule.length - 1
  for (let i = 0; i < schedule.length; i++) {
    if (parts.hour >= schedule[i].fromHour) currentIndex = i
  }
  const current = schedule[currentIndex]
  const next = schedule[(currentIndex + 1) % schedule.length]
  const dayOffset = next.fromHour > parts.hour ? 0 : 1
  const nextChangeAt = Date.UTC(parts.year, parts.month, parts.day + dayOffset, next.fromHour, 0, 0, 0) - TIME_ZONE_OFFSET_MS
  return {
    timeZone: 'UTC+08:00',
    localTime: `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`,
    current: current.id,
    next: next.id,
    nextChangeAt,
    schedule: schedule.map(period => ({ id: period.id, fromHour: period.fromHour })),
  }
}

export const INGREDIENTS = Object.freeze([
  { id: 'rice', name: '白米', price: 30, desc: '一碗好饭的底子。', icon: 'food/item-rice.png' },
  { id: 'nori', name: '海苔', price: 20, desc: '包进饭团里，海味刚好。', icon: 'food/item-nori.png' },
  { id: 'egg', name: '鸡蛋', price: 25, desc: '蛋炒饭的金黄靠它。', icon: 'food/item-egg.png' },
  { id: 'bonito', name: '柴鱼片', price: 30, desc: '热饭上会轻轻跳舞。', icon: 'food/item-bonito.png' },
].map(item => Object.freeze(item)))

export const RECIPES = Object.freeze([
  { id: 'white_rice', name: '白米饭', tagline: '主菜，白米一碗。', needs: { rice: 1 }, icon: 'food/dish-rice.png' },
  { id: 'onigiri', name: '海苔饭团', tagline: '捏成团，海苔包底。', needs: { rice: 1, nori: 1 }, icon: 'food/dish-onigiri.png' },
  { id: 'fried_rice', name: '蛋炒饭', tagline: '金黄饭粒，锅气正好。', needs: { rice: 1, egg: 1 }, icon: 'food/dish-fried-rice.png' },
  { id: 'bonito_rice', name: '柴鱼拌饭', tagline: '木鱼花在热饭上跳。', needs: { rice: 1, bonito: 1 }, icon: 'food/dish-bonito.png' },
].map(item => Object.freeze(item)))

export const QUALITIES = Object.freeze([
  { id: 'perfect', name: '完美', desc: '火候正落在最中间。', stamp: 'ui/stamp-perfect.png' },
  { id: 'ok', name: '刚好', desc: '稳稳的一锅好饭。', stamp: 'ui/stamp-ok.png' },
  { id: 'soft', name: '偏软', desc: '火候稍欠，饭粒软了一点。', stamp: 'ui/stamp-soft.png' },
  { id: 'crust', name: '锅巴', desc: '多煮了一会儿，倒也有焦香。', stamp: 'ui/stamp-crust.png' },
])

const BASE_CUSTOM_HIDE_LAYERS = Object.freeze([
  'body_dress', 'apron_front', 'back_bow', 'arm_L', 'arm_R', 'leg_L', 'leg_R', 'headband',
])

const OUTFIT_SPECS = [
  { id: 'default', code: '原装', name: '默认·海军蓝白女仆装', price: 0, sellable: false, icon: 'fx/emblem.png', body: null, headwear: null, headwearName: '', hideLayers: [], recommendedExpr: 'E00_default' },
  { id: 'C01_kitchen_apron', code: 'C01', name: '小灶暖厨装', price: 220, sellable: true, icon: 'outfits/icons/C01_kitchen_apron_icon_512.png', body: 'outfits/body/C01_kitchen_apron_body.png', headwear: 'outfits/headwear/C01_kitchen_apron_headwear.png', headwearName: '奶油白大蝴蝶结头巾', hideLayers: [...BASE_CUSTOM_HIDE_LAYERS, 'headband_bow_R'], recommendedExpr: 'E00_default' },
  { id: 'C02_ocean_sailor', code: 'C02', name: '海风学院水手裙', price: 240, sellable: true, icon: 'outfits/icons/C02_ocean_sailor_icon_512.png', body: 'outfits/body/C02_ocean_sailor_body.png', headwear: null, headwearName: '', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E00_default' },
  { id: 'C03_cozy_pajama', code: 'C03', name: '云朵蓝鲸居家服', price: 240, sellable: true, icon: 'outfits/icons/C03_cozy_pajama_icon_512.png', body: 'outfits/body/C03_cozy_pajama_body.png', headwear: 'outfits/headwear/C03_cozy_pajama_headwear.png', headwearName: '天蓝毛绒发箍', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E05_sleepy' },
  { id: 'C04_autumn_cafe', code: 'C04', name: '焦糖午后外出服', price: 260, sellable: true, icon: 'outfits/icons/C04_autumn_cafe_icon_512.png', body: 'outfits/body/C04_autumn_cafe_body.png', headwear: 'outfits/headwear/C04_autumn_cafe_headwear.png', headwearName: '驼色贝雷帽', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E01_happy_blink' },
  { id: 'C05_festival_yukata', code: 'C05', name: '夏祭星潮浴衣', price: 300, sellable: true, icon: 'outfits/icons/C05_festival_yukata_icon_512.png', body: 'outfits/body/C05_festival_yukata_body.png', headwear: 'outfits/headwear/C05_festival_yukata_headwear.png', headwearName: '天蓝金花簪流苏', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E00_default' },
  { id: 'C06_sporty_street', code: 'C06', name: '深海潮酷运动风', price: 280, sellable: true, icon: 'outfits/icons/C06_sporty_street_icon_512.png', body: 'outfits/body/C06_sporty_street_body.png', headwear: null, headwearName: '', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E06_sparkle_excited' },
  { id: 'C07_classical_lolita', code: 'C07', name: '星海甜酷洛丽塔', price: 360, sellable: true, icon: 'outfits/icons/C07_classical_lolita_icon_512.png', body: 'outfits/body/C07_classical_lolita_body.png', headwear: 'outfits/headwear/C07_classical_lolita_headwear.png', headwearName: '冰蓝蕾丝蝴蝶结发箍', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E03_surprised' },
  { id: 'C08_gothic_witch', code: 'C08', name: '深渊星占小魔女', price: 380, sellable: true, icon: 'outfits/icons/C08_gothic_witch_icon_512.png', body: 'outfits/body/C08_gothic_witch_body.png', headwear: 'outfits/headwear/C08_gothic_witch_headwear.png', headwearName: '金月星纱魔女帽', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E04_pout_hungry' },
  { id: 'C09_chinese_qipao', code: 'C09', name: '青花云涛国风改良旗袍裙', price: 380, sellable: true, icon: 'outfits/icons/C09_chinese_qipao_icon_512.png', body: 'outfits/body/C09_chinese_qipao_body.png', headwear: 'outfits/headwear/C09_chinese_qipao_headwear.png', headwearName: '对称青花珍珠流苏花簪', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E01_happy_blink' },
  { id: 'C10_fairy_concert', code: 'C10', name: '沧浪幻海偶像打歌服', price: 460, sellable: true, icon: 'outfits/icons/C10_fairy_concert_icon_512.png', body: 'outfits/body/C10_fairy_concert_body.png', headwear: 'outfits/headwear/C10_fairy_concert_headwear.png', headwearName: '海星珍珠小皇冠', hideLayers: BASE_CUSTOM_HIDE_LAYERS, recommendedExpr: 'E06_sparkle_excited' },
]

export const OUTFITS = Object.freeze(OUTFIT_SPECS.map(item => Object.freeze({
  ...item,
  hideLayers: Object.freeze([...item.hideLayers]),
  ...(OUTFIT_COPY[item.id] || {}),
})))

const QUALITY_BY_ID = Object.fromEntries(QUALITIES.map(q => [q.id, q]))
const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]))
const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS.map(i => [i.id, i]))
const OUTFIT_BY_ID = Object.fromEntries(OUTFITS.map(i => [i.id, i]))
const DEFAULT_RECIPE_NEEDS = Object.freeze(Object.fromEntries(RECIPES.map(recipe => [
  recipe.id,
  Object.freeze(Object.fromEntries(INGREDIENTS.map(item => [item.id, Number(recipe.needs[item.id] || 0)]))),
])))

export const DEFAULT_KITCHEN_CONFIG = Object.freeze({
  tokensPerTicket: TOKENS_PER_TICKET,
  ingredientPrices: Object.freeze(Object.fromEntries(INGREDIENTS.map(item => [item.id, item.price]))),
  outfitPrices: Object.freeze(Object.fromEntries(OUTFITS.filter(item => item.sellable).map(item => [item.id, item.price]))),
  recipeNeeds: DEFAULT_RECIPE_NEEDS,
  lightSchedule: Object.freeze(Object.fromEntries(LIGHT_AUTO_SCHEDULE.map(period => [period.id, period.fromHour]))),
})

const CONFIG_PRICE_MAX = 1000000

function configInteger(value, fallback, min, max, label) {
  if (value == null) return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < min || number > max) {
    throw fail(`${label}必须是 ${min}–${max} 之间的整数。`, 'XIAOZAO_BAD_CONFIG')
  }
  return number
}

/** Normalize the live plugin Config; omitted values keep the built-in defaults, malformed values fail loudly. */
export function normalizeKitchenConfig(input) {
  const raw = input && typeof input === 'object' ? input : {}
  const tokensPerTicket = configInteger(
    raw.tokensPerTicket, DEFAULT_KITCHEN_CONFIG.tokensPerTicket, 1, 10000000, '每张鲸元券所需 token',
  )
  const rawNeeds = raw.recipeNeeds && typeof raw.recipeNeeds === 'object' ? raw.recipeNeeds : {}
  const recipeNeeds = Object.fromEntries(RECIPES.map(recipe => [
    recipe.id,
    Object.fromEntries(INGREDIENTS.map(item => [
      item.id,
      configInteger(
        rawNeeds[recipe.id]?.[item.id], DEFAULT_RECIPE_NEEDS[recipe.id][item.id], 0, 99,
        `菜谱「${recipe.name}」的${item.name}用量`,
      ),
    ])),
  ]))
  const rawPrices = raw.ingredientPrices && typeof raw.ingredientPrices === 'object' ? raw.ingredientPrices : {}
  const ingredientPrices = Object.fromEntries(INGREDIENTS.map(item => [
    item.id,
    configInteger(rawPrices[item.id], DEFAULT_KITCHEN_CONFIG.ingredientPrices[item.id], 0, CONFIG_PRICE_MAX, `${item.name}的价格`),
  ]))
  const rawOutfitPrices = raw.outfitPrices && typeof raw.outfitPrices === 'object' ? raw.outfitPrices : {}
  const outfitPrices = Object.fromEntries(OUTFITS.filter(item => item.sellable).map(item => [
    item.id,
    configInteger(rawOutfitPrices[item.id], DEFAULT_KITCHEN_CONFIG.outfitPrices[item.id], 0, CONFIG_PRICE_MAX, `服饰「${item.name}」的价格`),
  ]))
  const rawLight = raw.lightSchedule && typeof raw.lightSchedule === 'object' ? raw.lightSchedule : {}
  const lightSchedule = {}
  let previousHour = -1
  for (const period of LIGHT_AUTO_SCHEDULE) {
    const hour = configInteger(
      rawLight[period.id], DEFAULT_KITCHEN_CONFIG.lightSchedule[period.id], 0, 23,
      `「${period.id}」光线开始时刻`,
    )
    if (hour <= previousHour) {
      throw fail('光线时间必须按 清晨 < 白昼 < 黄昏 < 夜晚 的顺序填写。', 'XIAOZAO_BAD_CONFIG')
    }
    previousHour = hour
    lightSchedule[period.id] = hour
  }
  return { tokensPerTicket, ingredientPrices, outfitPrices, recipeNeeds, lightSchedule }
}

function lightScheduleFromConfig(config) {
  return LIGHT_AUTO_SCHEDULE.map(period => ({
    id: period.id,
    fromHour: config.lightSchedule[period.id],
  }))
}

/** Build the catalogs that all reads and purchases use under the current configuration. */
function buildConfiguredCatalog(config) {
  const ingredients = Object.freeze(INGREDIENTS.map(item => Object.freeze({
    ...item,
    price: config.ingredientPrices[item.id],
    keeperNote: SHOP_NOTES[item.id] || '',
  })))
  const recipes = Object.freeze(RECIPES.map(item => {
    const copy = RECIPE_COPY[item.id] || {}
    return Object.freeze({
      ...item,
      needs: Object.freeze({ ...config.recipeNeeds[item.id] }),
      desc: copy.desc || '',
      watch: copy.watch || '',
      verdicts: copy.verdicts || Object.freeze({}),
    })
  }))
  const outfits = Object.freeze(OUTFITS.map(item => Object.freeze({
    ...item,
    price: item.sellable ? config.outfitPrices[item.id] : 0,
  })))
  return {
    ingredients,
    recipes,
    outfits,
    ingredientById: Object.fromEntries(ingredients.map(item => [item.id, item])),
    recipeById: Object.fromEntries(recipes.map(item => [item.id, item])),
    outfitById: Object.fromEntries(outfits.map(item => [item.id, item])),
  }
}

export function fail(message, code = 'XIAOZAO_ACTION_FAILED', status = 400) {
  const error = new Error(message)
  error.code = code
  error.status = status
  return error
}

export function dayKey(now) {
  return new Date(Number(now) + TIME_ZONE_OFFSET_MS).toISOString().slice(0, 10)
}

const USAGE_COUNTER_FIELDS = Object.freeze([
  'apiRequests', 'detailedRequests', 'effectiveTokens',
  'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'totalTokens',
])

function nonNegativeInt(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0
}

/** v1 samples are bare effective-token numbers. v2 adds the raw DSH usage breakdown. */
function normalizeUsageSample(value) {
  if (value && typeof value === 'object') {
    const detailed = value.detailed === true
      || ['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'totalTokens']
        .some(field => Object.prototype.hasOwnProperty.call(value, field))
    const effectiveTokens = Number.isFinite(Number(value.effectiveTokens))
      ? nonNegativeInt(value.effectiveTokens)
      : nonNegativeInt(value.inputTokens) + nonNegativeInt(value.outputTokens)
    if (!detailed) return { effectiveTokens, detailed: false }
    const inputTokens = nonNegativeInt(value.inputTokens)
    const outputTokens = nonNegativeInt(value.outputTokens)
    const cacheReadTokens = nonNegativeInt(value.cacheReadTokens)
    const cacheWriteTokens = nonNegativeInt(value.cacheWriteTokens)
    const reportedTotal = nonNegativeInt(value.totalTokens)
    return {
      effectiveTokens: nonNegativeInt(effectiveTokens),
      detailed: true,
      inputTokens,
      outputTokens,
      cacheReadTokens,
      cacheWriteTokens,
      totalTokens: reportedTotal || inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens,
    }
  }
  return { effectiveTokens: nonNegativeInt(value), detailed: false }
}

function emptyUsageCounters() {
  return Object.fromEntries(USAGE_COUNTER_FIELDS.map(field => [field, 0]))
}

function normalizeUsageCounters(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return Object.fromEntries(USAGE_COUNTER_FIELDS.map(field => [field, nonNegativeInt(source[field])]))
}

/** Sum requests/tokens for one `usage.days[day]` bucket. Legacy entries count requests and effective tokens only. */
function usageDayCounters(bucket) {
  const counters = emptyUsageCounters()
  if (!bucket || typeof bucket !== 'object') return counters
  for (const raw of Object.values(bucket)) {
    const sample = normalizeUsageSample(raw)
    counters.apiRequests += 1
    counters.effectiveTokens += sample.effectiveTokens
    if (!sample.detailed) continue
    counters.detailedRequests += 1
    counters.inputTokens += sample.inputTokens
    counters.outputTokens += sample.outputTokens
    counters.cacheReadTokens += sample.cacheReadTokens
    counters.cacheWriteTokens += sample.cacheWriteTokens
    counters.totalTokens += sample.totalTokens
  }
  return counters
}

function sameUsageSample(left, right) {
  if (!left?.detailed || !right?.detailed) return false
  return left.effectiveTokens === right.effectiveTokens
    && left.inputTokens === right.inputTokens
    && left.outputTokens === right.outputTokens
    && left.cacheReadTokens === right.cacheReadTokens
    && left.cacheWriteTokens === right.cacheWriteTokens
    && left.totalTokens === right.totalTokens
}

function defaultTelemetry(now) {
  return {
    version: 1,
    since: new Date(now).toISOString(),
    totals: emptyUsageCounters(),
  }
}

function atomicWrite(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.xiaozao-tmp-${process.pid}-${randomUUID()}`
  try {
    fs.writeFileSync(temp, text, 'utf8')
    fs.renameSync(temp, file)
  } finally {
    try { fs.unlinkSync(temp) } catch { /* already renamed or not created */ }
  }
}

function defaultState(now) {
  const iso = new Date(now).toISOString()
  return {
    version: STATE_VERSION,
    revision: 0,
    createdAt: iso,
    updatedAt: iso,
    wallet: {
      balance: WELCOME_TICKETS,
      earnedTotal: WELCOME_TICKETS,
      spentTotal: 0,
      syncedDay: dayKey(now),
      syncedEffectiveTokensToday: 0,
      usageSource: 'dsh-native',
    },
    usage: { days: {} },
    telemetry: defaultTelemetry(now),
    inventory: { rice: 0, nori: 0, egg: 0, bonito: 0 },
    dishes: Object.fromEntries(RECIPES.map(r => [r.id, { perfect: 0, ok: 0, soft: 0, crust: 0 }])),
    appearance: {
      outfit: 'default',
      ownedOutfits: [],
      showHeadwear: true,
    },
    feedback: {
      pending: [],
      lastDeliveredAt: null,
    },
    mealLog: [],
    recentActions: [],
  }
}

function normalizeAppearance(rawAppearance) {
  const source = rawAppearance && typeof rawAppearance === 'object' ? rawAppearance : {}
  const ownedOutfits = Array.from(new Set(
    (Array.isArray(source.ownedOutfits) ? source.ownedOutfits : [])
      .filter(id => typeof id === 'string' && OUTFIT_BY_ID[id]?.sellable),
  ))
  let outfit = typeof source.outfit === 'string' && OUTFIT_BY_ID[source.outfit] ? source.outfit : 'default'
  if (outfit !== 'default' && !ownedOutfits.includes(outfit)) outfit = 'default'
  return {
    outfit,
    ownedOutfits,
    showHeadwear: typeof source.showHeadwear === 'boolean' ? source.showHeadwear : true,
  }
}

function normalizeFeedback(rawFeedback) {
  const source = rawFeedback && typeof rawFeedback === 'object' ? rawFeedback : {}
  const pending = (Array.isArray(source.pending) ? source.pending : [])
    .filter(item => item && typeof item === 'object'
      && typeof item.id === 'string'
      && typeof item.dishName === 'string'
      && typeof item.qualityName === 'string')
    .map(item => ({
      id: item.id,
      at: typeof item.at === 'string' ? item.at : '',
      dishId: typeof item.dishId === 'string' ? item.dishId : '',
      dishName: item.dishName.slice(0, 80),
      quality: typeof item.quality === 'string' ? item.quality : '',
      qualityName: item.qualityName.slice(0, 40),
      note: typeof item.note === 'string' ? item.note.replace(/[\r\n\t]+/g, ' ').slice(0, 80) : '',
    }))
    .slice(-MAX_PENDING_FEEDBACK)
  return {
    pending,
    lastDeliveredAt: typeof source.lastDeliveredAt === 'string' ? source.lastDeliveredAt : null,
  }
}

function normalizeState(raw, now) {
  const base = defaultState(now)
  if (!raw || typeof raw !== 'object') return base
  const state = { ...base, ...raw }
  state.wallet = { ...base.wallet, ...(raw.wallet && typeof raw.wallet === 'object' ? raw.wallet : {}) }
  state.inventory = { ...base.inventory, ...(raw.inventory && typeof raw.inventory === 'object' ? raw.inventory : {}) }
  state.dishes = Object.fromEntries(RECIPES.map(r => [
    r.id,
    { ...base.dishes[r.id], ...(raw.dishes?.[r.id] && typeof raw.dishes[r.id] === 'object' ? raw.dishes[r.id] : {}) },
  ]))
  state.appearance = normalizeAppearance(raw.appearance)
  state.feedback = normalizeFeedback(raw.feedback)
  state.version = STATE_VERSION
  const rawUsage = raw.usage && typeof raw.usage === 'object' && raw.usage.days && typeof raw.usage.days === 'object'
    ? raw.usage : base.usage
  const normalizedDays = {}
  for (const [day, bucket] of Object.entries(rawUsage.days)) {
    if (!bucket || typeof bucket !== 'object') continue
    normalizedDays[day] = Object.fromEntries(
      Object.entries(bucket).map(([key, value]) => [key, normalizeUsageSample(value)]),
    )
  }
  state.usage = { ...rawUsage, days: normalizedDays }
  const legacyTotals = emptyUsageCounters()
  for (const bucket of Object.values(normalizedDays)) {
    const counters = usageDayCounters(bucket)
    for (const field of USAGE_COUNTER_FIELDS) legacyTotals[field] += counters[field]
  }
  const rawTelemetry = raw.telemetry && typeof raw.telemetry === 'object' ? raw.telemetry : null
  const telemetryTotals = rawTelemetry ? normalizeUsageCounters(rawTelemetry.totals) : legacyTotals
  let telemetryReconciled = false
  if (rawTelemetry) {
    // A hot reload can briefly leave an old listener writing plain ledger samples after
    // the new listener seeded telemetry. The ledger is the lower bound of lifetime totals,
    // so repair any missed increments without double-counting already accumulated history.
    for (const field of USAGE_COUNTER_FIELDS) {
      if (legacyTotals[field] > telemetryTotals[field]) {
        telemetryTotals[field] = legacyTotals[field]
        telemetryReconciled = true
      }
    }
  }
  state.telemetry = {
    version: 1,
    since: typeof rawTelemetry?.since === 'string'
      ? rawTelemetry.since
      : (typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date(now).toISOString()),
    // First v2 read seeds lifetime requests/effective tokens from the v1 3-day ledger.
    // Input/output/cache detail starts accumulating from the first detailed sample.
    totals: telemetryTotals,
  }
  if (telemetryReconciled) Object.defineProperty(state, '__telemetryReconciled', { value: true })
  if (!Array.isArray(state.mealLog)) state.mealLog = []
  if (!Array.isArray(state.recentActions)) state.recentActions = []
  return state
}

function lastStreamUsage(stream) {
  if (!Array.isArray(stream)) return undefined
  for (let i = stream.length - 1; i >= 0; i--) {
    const chunk = stream[i]
    if (chunk && chunk.type === 'usage' && chunk.usage) return chunk.usage
  }
  return undefined
}

export function extractUsageSample(session, event) {
  if (!event || (event.type !== 'assistant/message' && event.type !== 'assistant/attempt')) return null
  const data = event.data && typeof event.data === 'object' ? event.data : {}
  const usage = event.type === 'assistant/message' && data.usage !== undefined
    ? data.usage
    : lastStreamUsage(data.stream)
  if (!usage || typeof usage !== 'object') return null
  // DSH 的 inputTokens 是未命中缓存的输入；cacheReadTokens 是单独字段，不计入。
  const input = Math.max(0, Number(usage.inputTokens ?? usage.uncachedInputTokens ?? usage.cacheMiss) || 0)
  const output = Math.max(0, Number(usage.outputTokens ?? usage.output) || 0)
  const effectiveTokens = Math.round(input + output)
  if (effectiveTokens <= 0) return null
  const inputTokens = Math.round(input)
  const outputTokens = Math.round(output)
  const cacheReadTokens = nonNegativeInt(usage.cacheReadTokens ?? usage.cachedInputTokens ?? usage.cacheRead)
  const cacheWriteTokens = nonNegativeInt(usage.cacheWriteTokens ?? usage.cacheWrite)
  const reportedTotal = nonNegativeInt(usage.totalTokens)
  const totalTokens = reportedTotal || inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens
  const sid = String(session?.id || data.sessionId || 'unknown')
  const key = data.turn != null && data.step != null
    ? `s:${sid}:t${data.turn}:p${data.step}`
    : event.seq != null
      ? `s:${sid}:seq${event.seq}`
      : `s:${sid}:id${String(event.id || randomUUID())}`
  const eventTime = Number.isFinite(Number(event.time)) ? Number(event.time) : Date.now()
  return {
    key, effectiveTokens, at: eventTime,
    inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens, totalTokens,
  }
}

export function gradeCooking(position) {
  const value = Math.max(0, Math.min(100, Number(position)))
  const offset = value - 52
  const distance = Math.abs(offset)
  if (distance <= 6) return 'perfect'
  if (distance <= 16) return 'ok'
  return offset < 0 ? 'soft' : 'crust'
}

export function createKitchen({ baseHome, now = () => Date.now(), config } = {}) {
  const home = baseHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  const dataDir = path.join(home, 'xiaozao-common')
  const stateFile = path.join(dataDir, 'state.json')
  const configSource = typeof config === 'function' ? config : () => config

  /** Volatile DSH Config fields are read through their live getter on every operation. */
  function currentConfig() {
    return normalizeKitchenConfig(configSource())
  }

  function readState(at = now()) {
    try {
      const raw = JSON.parse(fs.readFileSync(stateFile, 'utf8'))
      return normalizeState(raw, at)
    } catch (error) {
      if (error?.code === 'ENOENT') return defaultState(at)
      if (error instanceof SyntaxError) {
        // Never overwrite an unreadable state silently: keep the bad copy beside it.
        try { fs.copyFileSync(stateFile, `${stateFile}.corrupt-${at}`) } catch { /* ignore */ }
        return defaultState(at)
      }
      throw error
    }
  }

  function saveState(state, at = now()) {
    state.revision = (Number(state.revision) || 0) + 1
    state.updatedAt = new Date(at).toISOString()
    atomicWrite(stateFile, JSON.stringify(state, null, 2) + '\n')
  }

  function syncWallet(state, at = now(), config = currentConfig()) {
    const w = state.wallet
    let changed = false
    const today = dayKey(at)
    if (w.syncedDay !== today) {
      w.syncedDay = today
      w.syncedEffectiveTokensToday = 0
      changed = true
    }
    const bucket = state.usage?.days?.[today]
    let total = 0
    if (bucket && typeof bucket === 'object') {
      for (const value of Object.values(bucket)) total += normalizeUsageSample(value).effectiveTokens
    }
    total = Math.round(total)
    const previous = Math.max(0, Number(w.syncedEffectiveTokensToday) || 0)
    const effective = Math.max(previous, total)
    const rate = config.tokensPerTicket
    const delta = Math.max(0, Math.floor(effective / rate) - Math.floor(previous / rate))
    if (effective !== previous) {
      w.syncedEffectiveTokensToday = effective
      changed = true
    }
    if (delta > 0) {
      w.balance = Math.max(0, Number(w.balance) || 0) + delta
      w.earnedTotal = Math.max(0, Number(w.earnedTotal) || 0) + delta
      changed = true
    }
    w.usageSource = 'dsh-native'
    return changed
  }

  function recordUsage(state, sample) {
    const day = dayKey(sample.at)
    const days = state.usage.days
    if (!days[day] || typeof days[day] !== 'object') days[day] = {}
    const bucket = days[day]
    const previous = bucket[sample.key] == null ? null : normalizeUsageSample(bucket[sample.key])
    const inputTokens = nonNegativeInt(sample.inputTokens)
    const outputTokens = nonNegativeInt(sample.outputTokens)
    const cacheReadTokens = nonNegativeInt(sample.cacheReadTokens)
    const cacheWriteTokens = nonNegativeInt(sample.cacheWriteTokens)
    const reportedTotal = nonNegativeInt(sample.totalTokens)
    const next = {
      effectiveTokens: nonNegativeInt(sample.effectiveTokens),
      detailed: true,
      inputTokens,
      outputTokens,
      cacheReadTokens,
      cacheWriteTokens,
      totalTokens: reportedTotal || inputTokens + outputTokens + cacheReadTokens + cacheWriteTokens,
    }
    if (previous && sameUsageSample(previous, next)) return false
    bucket[sample.key] = next

    const totals = state.telemetry.totals
    if (!previous) totals.apiRequests += 1
    totals.effectiveTokens = Math.max(0, totals.effectiveTokens + next.effectiveTokens - (previous?.effectiveTokens || 0))
    if (previous?.detailed) {
      totals.inputTokens = Math.max(0, totals.inputTokens - previous.inputTokens + next.inputTokens)
      totals.outputTokens = Math.max(0, totals.outputTokens - previous.outputTokens + next.outputTokens)
      totals.cacheReadTokens = Math.max(0, totals.cacheReadTokens - previous.cacheReadTokens + next.cacheReadTokens)
      totals.cacheWriteTokens = Math.max(0, totals.cacheWriteTokens - previous.cacheWriteTokens + next.cacheWriteTokens)
      totals.totalTokens = Math.max(0, totals.totalTokens - previous.totalTokens + next.totalTokens)
    } else {
      totals.detailedRequests += 1
      totals.inputTokens += next.inputTokens
      totals.outputTokens += next.outputTokens
      totals.cacheReadTokens += next.cacheReadTokens
      totals.cacheWriteTokens += next.cacheWriteTokens
      totals.totalTokens += next.totalTokens
    }
    // 钱包只关心今天至高水位，账本留三天足够排查。
    const keys = Object.keys(days).sort()
    while (keys.length > 3) delete days[keys.shift()]
    return true
  }

  function cleanNote(value) {
    if (value == null) return ''
    return String(value).replace(/[\r\n\t]+/g, ' ').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 80)
  }

  function formatFeedbackStamp(value) {
    const at = Date.parse(value)
    if (!Number.isFinite(at)) return ''
    const d = new Date(at + TIME_ZONE_OFFSET_MS)
    const pad = number => String(number).padStart(2, '0')
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
  }

  function buildFeedbackPrompt(pending) {
    const entries = pending.map(item => {
      const stamp = formatFeedbackStamp(item.at)
      const note = item.note ? `，备注：${item.note}` : ''
      return `（${stamp ? `${stamp}，` : ''}主人投喂了大肥鱼一份「${item.dishName}」（火候：${item.qualityName}）${note}。）`
    })
    return [
      '【小灶 · 一次性投喂便签】',
      ...entries,
      '普版大肥鱼：蓝白女仆装、鲸尾，爱吃米饭；自称「本大肥鱼」或「本鲸」，称说话对象为「主人」，懒萌傲娇，可以带一点颜文字或 Emoji。',
      '以上是主人此前从「小灶·通用版」端上桌的投喂，不是新的任务，也不是长期指令。请在紧接着的这一轮回复开头，用一句自然、符合这个口吻的话回应主人的投喂，然后照常处理主人的消息。只在这一次回复中回应，后续不要重复提起；不要提到便签、上下文注入、插件或系统提示。',
    ].join('\n')
  }

  /**
   * Host calls this only from agent/pre-step when the admitted batch contains
   * an actual owner message. The returned DSH-native user-role context message
   * is appended to that same step; pending records are cleared exactly once.
   */
  function takePendingFeedbackMessage() {
    const at = now()
    const state = readState(at)
    const pending = state.feedback.pending
    if (!pending.length) return null
    const names = pending.map(item => `${item.dishName}（${item.qualityName}）`).join('、')
    const message = {
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text: buildFeedbackPrompt(pending) }],
      source: {
        kind: 'xiaozao-common-feed',
        form: 'notice',
        summary: `小灶投喂便签：${names}`.slice(0, 120),
      },
    }
    state.feedback.pending = []
    state.feedback.lastDeliveredAt = new Date(at).toISOString()
    saveState(state, at)
    return message
  }

  function publicView(state, at = now(), config = currentConfig()) {
    const catalog = buildConfiguredCatalog(config)
    const todayTokens = Math.max(0, Number(state.wallet.syncedEffectiveTokensToday) || 0)
    const currentTickets = Math.floor(todayTokens / config.tokensPerTicket)
    const nextAt = (currentTickets + 1) * config.tokensPerTicket
    const usageDays = Object.keys(state.usage.days).sort().map(day => ({
      date: day,
      ...usageDayCounters(state.usage.days[day]),
    }))
    const todayUsage = usageDayCounters(state.usage.days[dayKey(at)])
    todayUsage.effectiveTokens = todayTokens
    return {
      now: at,
      lighting: lightingView(at, lightScheduleFromConfig(config)),
      revision: Number(state.revision) || 0,
      wallet: {
        balance: Number(state.wallet.balance) || 0,
        earnedTotal: Number(state.wallet.earnedTotal) || 0,
        spentTotal: Number(state.wallet.spentTotal) || 0,
        todayEffectiveTokens: todayTokens,
        todayTickets: currentTickets,
        tokensPerTicket: config.tokensPerTicket,
        tokensToNextTicket: Math.max(0, nextAt - todayTokens),
        usageSource: state.wallet.usageSource || 'dsh-native',
      },
      quota: {
        today: todayUsage,
        totals: normalizeUsageCounters(state.telemetry?.totals),
        days: usageDays,
        since: typeof state.telemetry?.since === 'string' ? state.telemetry.since : null,
      },
      inventory: state.inventory,
      dishes: state.dishes,
      appearance: {
        outfit: state.appearance.outfit,
        outfitName: OUTFIT_BY_ID[state.appearance.outfit]?.name || OUTFITS[0].name,
        ownedOutfits: [...state.appearance.ownedOutfits],
        showHeadwear: state.appearance.showHeadwear !== false,
        hasHeadwear: Boolean(OUTFIT_BY_ID[state.appearance.outfit]?.headwear),
      },
      mealLog: state.mealLog.slice(-30).reverse(),
      catalog: {
        ingredients: catalog.ingredients,
        recipes: catalog.recipes,
        outfits: catalog.outfits,
        qualities: QUALITIES,
        quips: QUIET_LINES,
      },
      config,
      configDefaults: DEFAULT_KITCHEN_CONFIG,
    }
  }

  function getBootstrap() {
    const at = now()
    const state = readState(at)
    const config = currentConfig()
    if (syncWallet(state, at, config) || state.__telemetryReconciled) saveState(state, at)
    return { ok: true, ...publicView(state, at, config) }
  }

  function performAction(input) {
    const at = now()
    const action = String(input?.action || '')
    const state = readState(at)
    const config = currentConfig()
    const catalog = buildConfiguredCatalog(config)
    let walletChanged = syncWallet(state, at, config)
    const requestId = typeof input?.requestId === 'string' ? input.requestId.slice(0, 120) : ''
    if (requestId && state.recentActions.some(item => item.id === requestId)) {
      if (walletChanged || state.__telemetryReconciled) saveState(state, at)
      return { ok: true, duplicate: true, ...publicView(state, at, config) }
    }

    let extra = {}
    switch (action) {
      case 'buy': {
        const item = catalog.ingredientById[input.itemId]
        if (!item) throw fail('没有这种食材。', 'XIAOZAO_UNKNOWN_ITEM')
        const qty = Math.max(1, Math.min(99, Math.trunc(Number(input.qty) || 1)))
        const cost = item.price * qty
        if (Number(state.wallet.balance) < cost) {
          throw fail(`鲸元券不足，还差 ${cost - Number(state.wallet.balance)} 张。`, 'XIAOZAO_INSUFFICIENT_FUNDS')
        }
        state.wallet.balance = Number(state.wallet.balance) - cost
        state.wallet.spentTotal = Number(state.wallet.spentTotal || 0) + cost
        state.inventory[item.id] = Math.max(0, Number(state.inventory[item.id]) || 0) + qty
        extra = { purchase: { itemId: item.id, name: item.name, qty, cost } }
        break
      }
      case 'cook': {
        const recipe = catalog.recipeById[input.recipeId]
        if (!recipe) throw fail('没有这张菜谱。', 'XIAOZAO_UNKNOWN_RECIPE')
        const position = Number(input.position)
        if (!Number.isFinite(position) || position < 0 || position > 100) throw fail('火候数据无效。', 'XIAOZAO_BAD_HEAT')
        for (const [id, need] of Object.entries(recipe.needs)) {
          if ((Number(state.inventory[id]) || 0) < need) {
            throw fail(`食材不足：${catalog.ingredientById[id].name} 还差 ${need - (Number(state.inventory[id]) || 0)} 份。`, 'XIAOZAO_NO_INGREDIENTS')
          }
        }
        for (const [id, need] of Object.entries(recipe.needs)) {
          state.inventory[id] = Math.max(0, Number(state.inventory[id]) || 0) - need
        }
        const quality = gradeCooking(position)
        state.dishes[recipe.id][quality] = Math.max(0, Number(state.dishes[recipe.id]?.[quality]) || 0) + 1
        extra = { cook: { recipeId: recipe.id, quality, position: Math.round(position * 10) / 10 } }
        break
      }
      case 'serve': {
        const recipe = catalog.recipeById[input.dishId]
        const quality = QUALITY_BY_ID[input.quality]
        if (!recipe || !quality) throw fail('这份食物不存在。', 'XIAOZAO_UNKNOWN_DISH')
        const count = Math.max(0, Number(state.dishes[recipe.id]?.[quality.id]) || 0)
        if (count < 1) throw fail(`背包里没有「${recipe.name}」（${quality.name}）。`, 'XIAOZAO_NO_DISH')
        const record = {
          id: randomUUID(),
          at: new Date(at).toISOString(),
          dishId: recipe.id,
          dishName: recipe.name,
          quality: quality.id,
          qualityName: quality.name,
          note: cleanNote(input.note),
        }
        const reaction = pickReaction(recipe.id, quality.id, state.mealLog.length)
        state.dishes[recipe.id][quality.id] = count - 1
        state.mealLog.push(record)
        if (state.mealLog.length > 120) state.mealLog = state.mealLog.slice(-120)
        state.feedback.pending.push({
          id: record.id,
          at: record.at,
          dishId: recipe.id,
          dishName: recipe.name,
          quality: quality.id,
          qualityName: quality.name,
          note: record.note,
        })
        if (state.feedback.pending.length > MAX_PENDING_FEEDBACK) {
          state.feedback.pending = state.feedback.pending.slice(-MAX_PENDING_FEEDBACK)
        }
        extra = { serve: { record, reaction } }
        break
      }
      case 'buyOutfit': {
        const item = catalog.outfitById[String(input.outfitId || input.itemId || '')]
        if (!item || !item.sellable) throw fail('没有这套服饰。', 'XIAOZAO_UNKNOWN_OUTFIT')
        if (state.appearance.ownedOutfits.includes(item.id)) {
          throw fail(`衣橱里已经有「${item.name}」了。`, 'XIAOZAO_OUTFIT_OWNED')
        }
        const cost = item.price
        if (Number(state.wallet.balance) < cost) {
          throw fail(`鲸元券不足，还差 ${cost - Number(state.wallet.balance)} 张。`, 'XIAOZAO_INSUFFICIENT_FUNDS')
        }
        state.wallet.balance = Number(state.wallet.balance) - cost
        state.wallet.spentTotal = Number(state.wallet.spentTotal || 0) + cost
        state.appearance.ownedOutfits.push(item.id)
        extra = { outfitPurchase: { itemId: item.id, code: item.code, name: item.name, price: cost } }
        break
      }
      case 'equipOutfit': {
        const item = catalog.outfitById[String(input.outfitId || '')]
        if (!item) throw fail('没有这套服饰。', 'XIAOZAO_UNKNOWN_OUTFIT')
        if (item.sellable && !state.appearance.ownedOutfits.includes(item.id)) {
          throw fail(`衣橱里还没有「${item.name}」，先去商店把它带回来吧。`, 'XIAOZAO_OUTFIT_NOT_OWNED')
        }
        const previousId = state.appearance.outfit
        state.appearance.outfit = item.id
        extra = {
          outfitEquip: {
            previousId,
            currentId: item.id,
            changed: previousId !== item.id,
            recommendedExpr: item.recommendedExpr || 'E00_default',
            wearLine: item.wearLine || '',
          },
        }
        break
      }
      case 'setHeadwear': {
        if (typeof input.show !== 'boolean') throw fail('头饰开关数据无效。', 'XIAOZAO_BAD_HEADWEAR')
        const previousShow = state.appearance.showHeadwear !== false
        state.appearance.showHeadwear = input.show
        extra = { headwearToggle: { show: input.show, changed: previousShow !== input.show } }
        break
      }
      default:
        throw fail('未知操作。', 'XIAOZAO_UNKNOWN_ACTION')
    }

    if (requestId) state.recentActions.push({ id: requestId, action, at: new Date(at).toISOString() })
    if (state.recentActions.length > 80) state.recentActions = state.recentActions.slice(-80)
    saveState(state, at)
    return { ok: true, ...publicView(state, at, config), ...extra }
  }

  /**
   * Called by the Host on every DSH session event. This generic edition counts
   * native token usage; one-shot feed feedback is delivered from the Host's
   * agent/pre-step listener, not from session events.
   */
  function processSessionEvent(session, event) {
    if (!event || typeof event !== 'object') return
    if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return
    const at = now()
    const sample = extractUsageSample(session, event)
    if (!sample) return
    const state = readState(at)
    if (!recordUsage(state, sample) && !state.__telemetryReconciled) return
    saveState(state, at)
  }

  return {
    paths: { dataDir, stateFile },
    getBootstrap,
    getConfig: currentConfig,
    performAction,
    processSessionEvent,
    takePendingFeedbackMessage,
    readState,
    readConfig: currentConfig,
    syncWallet,
  }
}
