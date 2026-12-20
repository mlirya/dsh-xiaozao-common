/**
 * 小灶·通用版 · Client UI
 * 左侧 Live2D 通用版立绘舞台 + 台词气泡 + 右侧 背包 / 商店 / 小窝厨房 / 额度 / 设置（不改写 AGENTS.md）。
 */
window.__ModuleLoader__.load({
  id: '@local/xiaozao-common',
  factory(require) {
    const React = require('react')
    const { useEffect, useRef, useState } = React
    const h = React.createElement
    const NS = 'xiaozaoCommon'
    const API = '/xiaozao-common'
    const LIGHT_KEY = 'xiaozao-common:light'
    const LIGHT_IDS = ['auto', 'morning', 'day', 'sunset', 'night', 'rainy']
    const AUTO_LIGHT_IDS = ['morning', 'day', 'sunset', 'night']
    let tt = (key) => zh[key] || key

    const zh = {
      title: '小灶·通用版',
      subtitle: '柴米油盐 · 火候自有分寸',
      sidebar: '小灶·通用',
      loading: '正在给小灶生火…',
      loadFailTitle: '小灶暂时熄火了',
      loadFailHint: '读取不到本地状态。检查 DSH 日志后点一下重试。',
      retry: '再点一次火',
      actionFailed: '这一步没做成。',
      lightLabel: '光线：{name}',
      stageAria: '小灶舞台',
      charAlt: '小灶值守立绘',
      duty: '小灶值守中',
      tapAria: '点击大肥鱼切换表情与闲话，只换展示不动存档。',
      bubbleTag: '大肥鱼 🐳',
      'quip.bag': '呼啊……让本大肥鱼看看主人今天又攒了些什么好东西 🍚',
      'quip.shop': '主人要买白米的话多拿两袋也没关系，本鲸才不是贪吃呢 (//·/ω/·//)',
      'quip.kitchen': '小灶生火啦！主人盯紧金色区间，本大肥鱼在旁边加油哦 ✨',
      'light.auto': '自动',
      'light.morning': '清晨',
      'light.day': '白昼',
      'light.sunset': '黄昏',
      'light.night': '夜晚',
      'light.rainy': '雨天',
      'light.autoActive': '自动 · {name}',
      'light.title': '点击切换小灶的光线；纯装饰，不改动游戏状态。',
      'light.autoTitle': '时间感知已开启：按小灶时间（UTC+8），现在是{current}，{time} 会自动切换到{next}。点击可切换光线模式。',
      'light.manualTitle': '手动光线：{name}。点击可切换；切回「自动」后由时间感知按时间接管。',
      'tab.bag': '背包',
      'tab.shop': '商店',
      'tab.kitchen': '小窝厨房',
      'tab.quota': '额度',
      'tab.settings': '设置',
      'wallet.ticket': '鲸元券',
      'wallet.today': '今日有效',
      'wallet.rule': '有效 token {tokens} · {rate} token = 1 张券 · 距下一张 {next}',
      'wallet.ticketTitle': '当前鲸元券余额。',
      'wallet.tokenTitle': '今日有效 token：{tokens}；距下一张鲸元券还差 {next} token。',
      'quota.title': '额度观测',
      'quota.balance': '当前余额',
      'quota.earned': '累计获得',
      'quota.spent': '累计消费',
      'quota.today': '今日用量',
      'quota.todaySub': '按 UTC+8 自然日。有效 token = 未缓存输入 + 输出。',
      'quota.requests': 'API 请求',
      'quota.effectiveTokens': '有效 token',
      'quota.todayTickets': '今日已折券',
      'quota.nextTicket': '距下一张券',
      'quota.times': '次',
      'quota.cards': '张',
      'quota.tokenUnit': 'token',
      'quota.nextProgress': '本张进度：{have} / {need} token',
      'quota.totals': '累计观测',
      'quota.cumulativeRequests': '累计 API 请求',
      'quota.cumulativeEffective': '累计有效 token',
      'quota.detail': '今日 Token 明细',
      'quota.detailCovered': '已记录 {detailed} / {total} 次请求的输入、输出和缓存明细。',
      'quota.detailLegacy': '明细从 v0.2.0 起逐次补齐；更早的账本只保留请求数与有效 token。',
      'quota.input': '未缓存输入',
      'quota.output': '输出',
      'quota.cacheRead': '缓存读取',
      'quota.cacheWrite': '缓存写入',
      'quota.allTokens': '含缓存总 token',
      'quota.days': '近 3 日账本',
      'quota.date': '日期',
      'quota.requestsShort': '请求',
      'quota.effectiveShort': '有效 token',
      'quota.foot': '只读观测：数值来自 DSH 本地 usage 事件，不发额外 API 请求。',

      'bag.dishes': '成品',
      'bag.ingredients': '食材',
      'bag.emptyDishes': '背包里还没有成品。去小窝厨房煮第一锅吧。',
      'bag.serve': '端上桌',
      'bag.log': '用餐簿',
      'bag.logEmpty': '还没有用餐记录。第一顿，等你开火。',
      'bag.noteLabel': '这一顿的备注（可选）',
      'bag.notePlaceholder': '例如：写完这一章，犒劳自己',
      'bag.serveTitle': '记下这一顿？',
      'bag.serveConfirm': '记入用餐簿',
      'bag.cancel': '再放一会儿',
      'bag.servedToast': '已记入用餐簿。',
      'bag.quality': '火候：{name}',
      'bag.noteShown': '备注：{note}',
      'bag.photoAlt': '热气腾腾的菜',
      'bag.wardrobe': '衣橱换装',
      'bag.wardrobeMeta': '已解锁 {owned}/{total} 套',
      'bag.lookNow': '当前穿着：{outfit}',
      'bag.headwear': '专属头饰',
      'bag.headwearShown': '佩戴中（{name}）',
      'bag.headwearHidden': '已收起（{name}）',
      'bag.headwearNone': '当前服饰无专属头饰',
      'bag.headwearHide': '收起',
      'bag.headwearShow': '戴上',
      'bag.headwearHidToast': '已收起专属头饰。',
      'bag.headwearShownToast': '已戴上专属头饰。',
      'bag.outfitWornState': '穿着中',
      'bag.outfitOwnedState': '点击换穿',
      'bag.outfitLockedState': '未拥有 · 去商店',
      'bag.defaultOutfitTag': '原装',
      'bag.outfitEquippedToast': '已换上「{name}」。',

      'shop.banner': '补给铺',
      'shop.sub': '用鲸元券换点米、配菜和新衣服。',
      'shop.buy': '买 1 份',
      'shop.owned': '已有 {n}',
      'shop.insufficient': '券不够',
      'shop.bought': '「{name}」×{qty} 已放进背包。',
      'shop.outfitHeading': '小灶衣橱 · 新衣架',
      'shop.outfitSub': '十套通用换装，买下后可在背包衣橱随时换穿或收起头饰。',
      'shop.buyOutfit': '带回衣橱',
      'shop.outfitOwnedSmall': '已收进衣橱，随时可以换穿。',
      'shop.outfitWear': '立即换穿',
      'shop.outfitWearing': '穿着中',
      'shop.outfitBought': '「{name}」已放进衣橱。',

      'kitchen.banner': '小窝厨房',
      'kitchen.sub': '挑一张菜谱，看准火候。',
      'kitchen.have': '现有 {n}',
      'kitchen.need': '需要 {n}',
      'kitchen.canCook': '材料齐了',
      'kitchen.missing': '还缺 {name} ×{n}',
      'kitchen.start': '开火',
      'kitchen.stop': '起锅！',
      'kitchen.judging': '……在等这一锅。',
      'kitchen.tip': '指针进入金色区间时起锅。太早偏软，太晚锅巴。',
      'kitchen.under': '偏软',
      'kitchen.perfectZone': '刚好',
      'kitchen.over': '锅巴',
      'kitchen.legend': '36–68 为刚好区间（其中 46–58 完美）；低于 36 偏软，高于 68 锅巴。',
      'kitchen.heatValue': '{zone}，指针在 {n}',
      'kitchen.heatAria': '火候条',
      'kitchen.resultTitle': '出锅了',
      'kitchen.goBag': '去背包',
      'kitchen.again': '再煮一锅',
      'kitchen.noIngredients': '食材不够了。去商店补点米吧。',
      'kitchen.goShop': '去商店',
      'kitchen.perfectToast': '火候正中，完美出锅。',
      'kitchen.cookSaved': '已收进背包。',

      'settings.title': '小灶设置',
      'settings.sub': '改完点「保存设置」。配置写入 DSH 的插件配置，重载和升级后仍保留。',
      'settings.economy': '换算与定价',
      'settings.tokenRate': '每张鲸元券所需有效 token',
      'settings.tokenHint': '默认 1,000。改动只影响之后的入账；已入账的券不追溯。',
      'settings.ingredients': '食材单价',
      'settings.outfits': '服饰定价',
      'settings.priceField': '{name} 单价',
      'settings.recipes': '菜谱用料',
      'settings.recipeHint': '每格是一份菜谱要消耗的食材数量，0 表示不用；所有数值都是 0–99 的整数。',
      'settings.needField': '{recipe} · {ingredient} 用量',
      'settings.lighting': '时间感知光线',
      'settings.lightingHint': '按 UTC+8，四个开始时刻必须满足 清晨 < 白昼 < 黄昏 < 夜晚，均为 0–23 的整点。',
      'settings.hourField': '{name}开始时刻（时）',
      'settings.impact': '改动只影响之后的兑换、购买和做菜；不会重算历史流水、补券、扣券或改动已有成品。',
      'settings.save': '保存设置',
      'settings.saving': '正在保存…',
      'settings.reset': '恢复默认值',
      'settings.unsaved': '有未保存的修改。',
      'settings.saved': '设置已保存并立即生效。',
      'settings.saveFailed': '设置没保存成功。',
      'settings.noChanges': '没有可保存的修改。',
      'settings.lightOrder': '光线时间必须按 清晨 < 白昼 < 黄昏 < 夜晚 递增。',
      'settings.invalidNumber': '所有数值都必须是允许范围内的整数。',
    }

    const en = {
      title: 'Little Stove · Standard',
      subtitle: 'Rice, sides, and a steady flame',
      sidebar: 'Little Stove',
      loading: 'Lighting the stove…',
      loadFailTitle: 'The stove went out',
      loadFailHint: 'Could not read local state. Check the DSH log and try again.',
      retry: 'Light it again',
      actionFailed: 'That step did not work.',
      lightLabel: 'Light: {name}',
      stageAria: 'Little Stove stage',
      charAlt: 'Character illustration',
      duty: 'On stove duty',
      tapAria: 'Click Da Feiyu to switch expression and idle line.',
      bubbleTag: 'Da Feiyu 🐳',
      'quip.bag': 'Yawn… let me see what Master has gathered today.',
      'quip.shop': 'Stock up on white rice if you like — I am definitely not just hungry!',
      'quip.kitchen': 'Watch the golden heat band, Master!',
      'light.auto': 'Auto',
      'light.morning': 'Morning',
      'light.day': 'Day',
      'light.sunset': 'Sunset',
      'light.night': 'Night',
      'light.rainy': 'Rain',
      'light.autoActive': 'Auto · {name}',
      'light.title': 'Click to cycle the kitchen lighting. Purely decorative and never changes game state.',
      'light.autoTitle': 'Time-aware lighting is on (kitchen time, UTC+8): it is {current}; at {time} it switches to {next}. Click to change the lighting mode.',
      'light.manualTitle': 'Manual light: {name}. Click to cycle; choose Auto to let the time-aware lighting take over.',
      'tab.bag': 'Bag',
      'tab.shop': 'Shop',
      'tab.kitchen': 'Little Kitchen',
      'tab.quota': 'Usage',
      'tab.settings': 'Settings',
      'wallet.ticket': 'Whale vouchers',
      'wallet.today': 'Effective',
      'wallet.rule': 'Effective tokens {tokens} · {rate} tokens = 1 voucher · next in {next}',
      'wallet.ticketTitle': 'Current whale voucher balance.',
      'wallet.tokenTitle': 'Effective tokens today: {tokens}; {next} more until the next voucher.',
      'quota.title': 'Usage observatory',
      'quota.balance': 'Current balance',
      'quota.earned': 'Total earned',
      'quota.spent': 'Total spent',
      'quota.today': 'Today',
      'quota.todaySub': 'UTC+8 calendar day. Effective tokens = uncached input + output.',
      'quota.requests': 'API requests',
      'quota.effectiveTokens': 'Effective tokens',
      'quota.todayTickets': 'Vouchers earned today',
      'quota.nextTicket': 'To next voucher',
      'quota.times': 'requests',
      'quota.cards': 'vouchers',
      'quota.tokenUnit': 'tokens',
      'quota.nextProgress': 'This voucher: {have} / {need} tokens',
      'quota.totals': 'Lifetime (observed)',
      'quota.cumulativeRequests': 'API requests',
      'quota.cumulativeEffective': 'Effective tokens',
      'quota.detail': 'Today’s token breakdown',
      'quota.detailCovered': 'Input, output and cache detail is available for {detailed} of {total} requests.',
      'quota.detailLegacy': 'Breakdown is filled in per request from v0.2.0; earlier ledger rows keep request counts and effective tokens only.',
      'quota.input': 'Uncached input',
      'quota.output': 'Output',
      'quota.cacheRead': 'Cache read',
      'quota.cacheWrite': 'Cache write',
      'quota.allTokens': 'Total incl. cache',
      'quota.days': 'Last 3 days',
      'quota.date': 'Date',
      'quota.requestsShort': 'Requests',
      'quota.effectiveShort': 'Effective tokens',
      'quota.foot': 'Read-only view from local DSH usage events; it makes no extra API requests.',

      'bag.dishes': 'Dishes',
      'bag.ingredients': 'Ingredients',
      'bag.emptyDishes': 'No finished dishes yet. Light the stove in the Little Kitchen.',
      'bag.serve': 'Serve it',
      'bag.log': 'Meal log',
      'bag.logEmpty': 'No meals logged yet. Cook the first pot when you are ready.',
      'bag.noteLabel': 'Note for this meal (optional)',
      'bag.notePlaceholder': 'e.g. Finished a milestone — treat yourself',
      'bag.serveTitle': 'Log this meal?',
      'bag.serveConfirm': 'Add to meal log',
      'bag.cancel': 'Not yet',
      'bag.servedToast': 'Added to the meal log.',
      'bag.quality': 'Heat: {name}',
      'bag.noteShown': 'Note: {note}',
      'bag.photoAlt': 'A steaming dish',
      'bag.wardrobe': 'Wardrobe',
      'bag.wardrobeMeta': '{owned}/{total} outfits',
      'bag.lookNow': 'Wearing: {outfit}',
      'bag.headwear': 'Headwear',
      'bag.headwearShown': 'Shown ({name})',
      'bag.headwearHidden': 'Hidden ({name})',
      'bag.headwearNone': 'No exclusive headwear',
      'bag.headwearHide': 'Hide',
      'bag.headwearShow': 'Show',
      'bag.headwearHidToast': 'Headwear hidden.',
      'bag.headwearShownToast': 'Headwear shown.',
      'bag.outfitWornState': 'Wearing',
      'bag.outfitOwnedState': 'Click to wear',
      'bag.outfitLockedState': 'Not owned · Shop',
      'bag.defaultOutfitTag': 'Default',
      'bag.outfitEquippedToast': 'Put on {name}.',

      'shop.banner': 'The Pantry',
      'shop.sub': 'Turn whale vouchers into rice, sides, and outfits.',
      'shop.buy': 'Buy 1',
      'shop.owned': 'Owned {n}',
      'shop.insufficient': 'Not enough vouchers',
      'shop.bought': '{name} ×{qty} went into the bag.',
      'shop.outfitHeading': 'Wardrobe · Outfits',
      'shop.outfitSub': 'Ten interchangeable outfits. Wear or toggle headwear anytime.',
      'shop.buyOutfit': 'Get outfit',
      'shop.outfitOwnedSmall': 'In your wardrobe — equip anytime.',
      'shop.outfitWear': 'Wear now',
      'shop.outfitWearing': 'Wearing',
      'shop.outfitBought': '{name} added to your wardrobe.',

      'kitchen.banner': 'Little Kitchen',
      'kitchen.sub': 'Pick a recipe. Watch the heat.',
      'kitchen.have': 'Have {n}',
      'kitchen.need': 'Need {n}',
      'kitchen.canCook': 'Ingredients ready',
      'kitchen.missing': 'Missing {name} ×{n}',
      'kitchen.start': 'Light the stove',
      'kitchen.stop': 'Take it off!',
      'kitchen.judging': '…waiting for this pot.',
      'kitchen.tip': 'Take it off when the needle enters the gold band. Too early is soft; too late is crust.',
      'kitchen.under': 'Soft',
      'kitchen.perfectZone': 'Just right',
      'kitchen.over': 'Crust',
      'kitchen.legend': '36–68 is the just-right band (46–58 is perfect); below 36 is soft and above 68 is crust.',
      'kitchen.heatValue': '{zone}, needle at {n}',
      'kitchen.heatAria': 'Heat gauge',
      'kitchen.resultTitle': 'Out of the pot',
      'kitchen.goBag': 'Open bag',
      'kitchen.again': 'Cook another',
      'kitchen.noIngredients': 'Not enough ingredients. Refill at the shop.',
      'kitchen.goShop': 'Go to shop',
      'kitchen.perfectToast': 'The heat was perfect.',
      'kitchen.cookSaved': 'Added to the bag.',

      'settings.title': 'Kitchen settings',
      'settings.sub': 'Edit, then choose Save settings. Values persist in DSH plugin config across reloads and upgrades.',
      'settings.economy': 'Rate & prices',
      'settings.tokenRate': 'Effective tokens per voucher',
      'settings.tokenHint': 'Default 1,000. Changes apply to future accrual only; vouchers already granted are not recalculated.',
      'settings.ingredients': 'Ingredient prices',
      'settings.outfits': 'Outfit prices',
      'settings.priceField': '{name} price',
      'settings.recipes': 'Recipe ingredients',
      'settings.recipeHint': 'Each cell is the quantity consumed by one recipe; 0 means unused. All values are integers from 0 to 99.',
      'settings.needField': '{recipe} · {ingredient} quantity',
      'settings.lighting': 'Time-aware lighting',
      'settings.lightingHint': 'In UTC+8 the four start hours must increase: Morning < Day < Sunset < Night. Use integer hours from 0 to 23.',
      'settings.hourField': '{name} start hour',
      'settings.impact': 'Changes affect future exchanges, purchases and cooking only. Historical ledger entries, vouchers and finished dishes are not recalculated.',
      'settings.save': 'Save settings',
      'settings.saving': 'Saving…',
      'settings.reset': 'Restore defaults',
      'settings.unsaved': 'Unsaved changes.',
      'settings.saved': 'Settings saved and applied.',
      'settings.saveFailed': 'Could not save settings.',
      'settings.noChanges': 'Nothing to save.',
      'settings.lightOrder': 'Lighting hours must increase: Morning < Day < Sunset < Night.',
      'settings.invalidNumber': 'Every value must be an integer inside its allowed range.',
    }

    const CSS = `
.fyk-page{position:relative;width:100%;height:100%;min-height:600px;box-sizing:border-box;padding:14px;background:#040a12;color:#f4e9d6;font-family:"Microsoft YaHei UI","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif;overflow:auto;}
.fyk-page *{box-sizing:border-box;}
.fyk-shell{position:relative;isolation:isolate;width:100%;height:100%;min-height:572px;max-width:1640px;margin:0 auto;border-radius:24px;overflow:hidden;border:1px solid rgba(231,194,135,.28);background-color:#0a1420;background-size:cover;background-position:center;box-shadow:0 22px 70px rgba(0,0,0,.55);display:grid;grid-template-columns:minmax(0,1.38fr) minmax(410px,.9fr);}
.fyk-shell::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(90deg,rgba(4,10,17,.01) 0%,rgba(4,10,17,.05) 36%,rgba(5,12,20,.58) 56%,rgba(6,13,22,.94) 67%,rgba(7,15,24,.985) 100%),linear-gradient(180deg,rgba(4,9,15,.22) 0%,rgba(4,9,15,0) 24%,rgba(4,9,15,0) 66%,rgba(3,8,13,.62) 100%);}
.fyk-stage{position:relative;z-index:1;min-width:0;min-height:0;display:flex;align-items:flex-end;justify-content:center;padding:0 8px;}
.fyk-character-hit{appearance:none;display:flex;align-items:flex-end;justify-content:center;flex:none;position:relative;height:96%;max-height:96%;max-width:91%;aspect-ratio:864 / 1152;margin:0 0 1px;padding:0;border:0;border-radius:24px;background:transparent;color:inherit;font:inherit;cursor:pointer;transition:filter .18s,transform .14s;-webkit-tap-highlight-color:transparent;}
.fyk-character-hit:hover{filter:brightness(1.035);}
.fyk-character-hit:active{transform:translateY(1px);}
.fyk-character-hit:focus-visible{outline:2px solid #ffd483;outline-offset:4px;}
.fyk-character{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 18px 28px rgba(0,0,0,.56));user-select:none;pointer-events:none;}
.fyk-live2d-canvas{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .28s ease;}
.fyk-live2d-canvas.is-ready{opacity:1;visibility:visible;}
.fyk-stage-top{position:absolute;top:16px;left:18px;right:18px;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:10px;pointer-events:none;}
.fyk-duty{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:99px;background:rgba(6,16,27,.58);border:1px solid rgba(232,198,136,.25);color:#ead8b8;font-size:11px;letter-spacing:.08em;backdrop-filter:blur(7px);}
.fyk-duty-dot{width:6px;height:6px;border-radius:50%;background:#e8b86a;box-shadow:0 0 10px #efc375;flex:none;}
.fyk-light-btn{pointer-events:auto;appearance:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:99px;border:1px solid rgba(232,198,136,.25);background:rgba(6,16,27,.58);color:#ead8b8;font:inherit;font-size:11px;letter-spacing:.04em;backdrop-filter:blur(7px);}
.fyk-light-btn:hover{background:rgba(25,43,58,.78);border-color:rgba(244,205,137,.58);}
.fyk-light-btn:focus-visible,.fyk-tabs button:focus-visible,.fyk-btn:focus-visible,.fyk-dish:focus-visible,.fyk-recipe:focus-visible,.fyk-acc:focus-visible,.fyk-mini-btn:focus-visible{outline:2px solid #ffd483;outline-offset:2px;}
.fyk-bubble{position:absolute;left:22px;bottom:22px;z-index:5;max-width:min(395px,64%);padding:11px 16px 12px 17px;border-radius:15px 15px 15px 4px;background:rgba(7,17,28,.88);border:1px solid rgba(235,195,130,.38);box-shadow:0 12px 32px rgba(0,0,0,.42);backdrop-filter:blur(10px);color:#fbf0dd;font-size:13.5px;line-height:1.68;letter-spacing:.015em;animation:fykBubbleIn .32s ease both;}
.fyk-bubble-tag{display:block;margin-bottom:2px;color:#e5b56e;font-size:10.5px;letter-spacing:.1em;font-weight:700;}
.fyk-bubble-text{display:block;animation:fykBubbleIn .24s ease both;}
.fyk-panel{position:relative;z-index:3;min-width:0;min-height:0;display:flex;flex-direction:column;padding:20px 20px 13px;background:linear-gradient(180deg,rgba(9,20,33,.75),rgba(7,16,27,.925));backdrop-filter:blur(10px);border-left:1px solid rgba(220,180,115,.22);}
.fyk-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex:none;padding-bottom:12px;border-bottom:1px solid rgba(219,177,112,.18);}
.fyk-head-tools{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;}
.fyk-brand{display:flex;align-items:center;gap:9px;min-width:0;}
.fyk-brand>img{width:43px;height:43px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35));}
.fyk-brand h1{margin:0;font-family:"STSong","Songti SC","SimSun","Noto Serif SC",serif;font-size:20px;line-height:1.15;letter-spacing:.035em;font-weight:700;color:#f7e8ce;white-space:nowrap;}
.fyk-brand p{margin:4px 0 0;color:#b5a996;font-size:11px;letter-spacing:.035em;white-space:nowrap;}
.fyk-wallet{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:7px;flex:none;}
.fyk-stat{display:flex;align-items:center;gap:6px;min-width:78px;padding:6px 8px;border-radius:10px;background:rgba(5,15,26,.6);border:1px solid rgba(224,183,113,.15);}
.fyk-stat>img{width:22px;height:22px;object-fit:contain;flex:none;}
.fyk-stat small{display:block;color:#a99e8d;font-size:10.5px;line-height:1.15;white-space:nowrap;}
.fyk-stat strong{display:block;color:#f3d394;font-size:14.5px;line-height:1.3;font-weight:700;font-variant-numeric:tabular-nums;}
.fyk-pending-stack{display:flex;flex-direction:column;gap:6px;flex:none;margin-top:9px;}
.fyk-pending{display:flex;align-items:center;gap:7px;flex:none;padding:6px 10px;border-radius:9px;border:1px solid rgba(231,185,106,.24);background:rgba(222,170,88,.09);color:#efd6a6;font-size:11.5px;line-height:1.5;}
.fyk-pending img{width:18px;height:18px;object-fit:contain;flex:none;}
.fyk-rule{flex:none;margin-top:8px;padding:0 2px;color:#b8ab97;font-size:11.5px;line-height:1.55;font-variant-numeric:tabular-nums;}
.fyk-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:12px 0 12px;flex:none;}
.fyk-tabs button{appearance:none;cursor:pointer;position:relative;display:flex;align-items:center;justify-content:center;gap:4px;min-width:0;padding:9px 3px 8px;border-radius:11px 11px 8px 8px;border:1px solid rgba(217,174,107,.14);background:rgba(10,23,37,.48);color:#d6cab7;font:inherit;font-size:12.5px;font-weight:600;white-space:nowrap;transition:background .16s,border-color .16s,color .16s,transform .16s;}
.fyk-tabs button img{width:22px;height:22px;object-fit:contain;flex:none;opacity:.88;}
.fyk-tab-glyph{width:22px;height:22px;display:inline-grid;place-items:center;flex:none;font-size:18px;line-height:1;color:#d9b77b;}
.fyk-tabs button[aria-pressed="true"] .fyk-tab-glyph{color:#ffe8be;}
.fyk-tabs button:hover{background:rgba(21,42,60,.82);border-color:rgba(226,182,110,.38);color:#fff0d4;}
.fyk-tabs button[aria-pressed="true"]{background:linear-gradient(180deg,rgba(42,55,56,.54),rgba(18,34,45,.78));border-color:rgba(244,197,120,.67);color:#ffe8be;box-shadow:inset 0 -2px 0 rgba(245,196,111,.85);}
.fyk-tabs button[aria-pressed="true"] img{opacity:1;}
.fyk-tabs button:disabled{opacity:.5;cursor:default;}
.fyk-content{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding-right:4px;scrollbar-width:thin;scrollbar-color:rgba(207,164,96,.42) transparent;scroll-behavior:smooth;}
.fyk-content::-webkit-scrollbar{width:6px}
.fyk-content::-webkit-scrollbar-thumb{background:rgba(207,164,96,.34);border-radius:99px}
.fyk-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:2px 0 8px;}
.fyk-section-head h2{margin:0;font-family:"STSong","Songti SC","SimSun",serif;font-size:16px;font-weight:700;letter-spacing:.06em;color:#f1dfc3;}
.fyk-section-head small{color:#a69b88;font-size:11px;}
.fyk-section{margin-bottom:16px;}
.fyk-empty{padding:15px 16px;border-radius:12px;background:rgba(8,20,32,.58);border:1px dashed rgba(209,167,105,.25);color:#b8ad9e;font-size:12.5px;line-height:1.7;}
.fyk-empty .fyk-btn{margin-top:9px;}
.fyk-quota{display:flex;flex-direction:column;gap:10px;padding-bottom:16px;}
.fyk-quota-hero{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 15px;border-radius:16px;border:1px solid rgba(241,196,120,.34);background:linear-gradient(135deg,rgba(58,46,31,.66),rgba(13,31,44,.82));box-shadow:inset 0 0 0 1px rgba(255,223,154,.04);}
.fyk-quota-balance{display:flex;align-items:center;gap:10px;min-width:0;}
.fyk-quota-balance>img{width:42px;height:42px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3));}
.fyk-quota-balance small{display:block;color:#bba885;font-size:11px;letter-spacing:.08em;}
.fyk-quota-balance strong{display:inline-block;margin-top:2px;font-family:"STSong","Songti SC","SimSun","Noto Serif SC",serif;font-size:30px;line-height:1.15;font-weight:700;color:#ffe1a2;font-variant-numeric:tabular-nums;}
.fyk-quota-balance em{font-style:normal;margin-left:5px;color:#c8ad80;font-size:11.5px;}
.fyk-quota-rollup{display:flex;flex-direction:column;gap:4px;flex:none;text-align:right;color:#b6a793;font-size:11px;line-height:1.5;}
.fyk-quota-rollup b{color:#e8c68c;font-weight:600;font-variant-numeric:tabular-nums;}
.fyk-quota-card{padding:12px 13px;border-radius:14px;border:1px solid rgba(217,170,103,.18);background:rgba(8,21,34,.58);}
.fyk-quota-card h3{margin:0 0 4px;font-family:"STSong","Songti SC","SimSun",serif;font-size:16px;letter-spacing:.04em;color:#f2dfc1;}
.fyk-quota-sub{margin:0 0 9px;color:#b3a590;font-size:11px;line-height:1.55;}
.fyk-quota-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 8px;}
.fyk-quota-tile{min-width:0;padding:8px 10px;border-radius:11px;border:1px solid rgba(220,175,105,.14);background:rgba(5,15,26,.45);}
.fyk-quota-tile span{display:block;color:#a99b86;font-size:10.5px;line-height:1.35;}
.fyk-quota-tile b{display:inline-block;margin-top:3px;color:#f4dfbd;font-size:18px;line-height:1.25;font-variant-numeric:tabular-nums;}
.fyk-quota-tile small{margin-left:4px;color:#bfa67f;font-size:10.5px;}
.fyk-quota-meter{height:6px;margin-top:9px;border-radius:99px;overflow:hidden;background:rgba(3,11,20,.72);border:1px solid rgba(225,181,112,.15);}
.fyk-quota-meter i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#9f7446,#f2ca82);}
.fyk-quota-meter-copy{margin-top:5px;color:#a99b86;font-size:10.5px;line-height:1.5;text-align:right;}
.fyk-quota-totals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 8px;}
.fyk-quota-total{padding:7px 10px;border-radius:10px;background:rgba(5,15,26,.32);border:1px solid rgba(217,170,103,.1);}
.fyk-quota-total small{display:block;color:#a99b86;font-size:10.5px;line-height:1.35;}
.fyk-quota-total b{display:block;margin-top:2px;color:#e8c58a;font-size:14px;font-weight:600;line-height:1.4;font-variant-numeric:tabular-nums;}
.fyk-quota-breakdown{display:flex;flex-direction:column;gap:5px;}
.fyk-quota-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding-bottom:5px;border-bottom:1px solid rgba(215,172,106,.09);color:#c1b19a;font-size:12px;line-height:1.45;}
.fyk-quota-row:last-child{border-bottom:0;padding-bottom:0;}
.fyk-quota-row b{color:#f0d8af;font-weight:600;font-variant-numeric:tabular-nums;}
.fyk-quota-row.is-total{padding-top:4px;border-top:1px solid rgba(220,175,105,.17);border-bottom:0;color:#e2c28d;}
.fyk-quota-row.is-total b{color:#ffe0a1;}
.fyk-quota-detail-note{margin:8px 0 0;color:#978c7b;font-size:10.5px;line-height:1.6;}
.fyk-quota-table{width:100%;border-collapse:collapse;font-size:11.5px;color:#c4b49c;font-variant-numeric:tabular-nums;}
.fyk-quota-table th{padding:0 0 5px;border-bottom:1px solid rgba(219,175,108,.13);color:#a79a86;font-weight:400;text-align:left;}
.fyk-quota-table td{padding:5px 0;border-bottom:1px solid rgba(219,175,108,.08);}
.fyk-quota-table tr:last-child td{border-bottom:0;}
.fyk-quota-table th:nth-child(2),.fyk-quota-table td:nth-child(2),.fyk-quota-table th:nth-child(3),.fyk-quota-table td:nth-child(3){text-align:right;}
.fyk-quota-table td:nth-child(2),.fyk-quota-table td:nth-child(3){color:#e8c58d;}
.fyk-quota-foot{margin:0;color:#998d7d;font-size:10.5px;line-height:1.6;}
.fyk-dishes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;}
.fyk-dish{appearance:none;position:relative;cursor:pointer;display:flex;flex-direction:column;align-items:center;min-width:0;padding:11px 8px 9px;border-radius:14px;border:1px solid rgba(224,174,101,.18);background:linear-gradient(180deg,rgba(18,36,54,.78),rgba(9,22,36,.74));color:#f1e5d1;font:inherit;text-align:center;transition:transform .16s,border-color .16s,background .16s;}
.fyk-dish:hover{transform:translateY(-2px);border-color:rgba(255,213,130,.68);background:linear-gradient(180deg,rgba(26,46,61,.88),rgba(10,25,39,.84));}
.fyk-dish:disabled{opacity:.5;cursor:default;}
.fyk-dish>img{display:block;width:86px;height:86px;object-fit:contain;flex:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.35));}
.fyk-dish-name{display:block;font-size:14px;font-weight:700;margin-top:3px;line-height:1.35;}
.fyk-dish-quality{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:2px;color:#e4be80;font-size:11.5px;}
.fyk-dish-quality img{width:18px;height:18px;object-fit:contain;}
.fyk-dish-count{position:absolute;top:8px;right:10px;color:#e8c58c;font-size:11px;font-variant-numeric:tabular-nums;}
.fyk-dish-cta{margin-top:5px;color:#b3a899;font-size:11.5px;}
.fyk-dish:hover .fyk-dish-cta{color:#ffd797;}
.fyk-ing-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.fyk-ing{display:flex;align-items:center;gap:9px;min-width:0;padding:7px 10px;border-radius:12px;border:1px solid rgba(213,168,103,.14);background:rgba(10,23,37,.58);}
.fyk-ing>img{width:48px;height:48px;object-fit:contain;flex:none;}
.fyk-ing b{display:block;font-size:13px;font-weight:600;color:#eadbc3;}
.fyk-ing span{display:block;margin-top:2px;color:#c5ad88;font-size:11.5px;}
.fyk-ing.is-zero{opacity:.5;}
.fyk-acc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.fyk-acc{appearance:none;cursor:pointer;display:flex;align-items:center;gap:8px;min-width:0;padding:7px 9px;border-radius:12px;border:1px solid rgba(213,168,103,.16);background:rgba(10,23,37,.58);color:#eadbc3;font:inherit;text-align:left;transition:transform .16s,border-color .16s,background .16s;}
.fyk-acc:hover:not(:disabled){transform:translateY(-1px);border-color:rgba(244,196,119,.58);background:rgba(21,42,59,.82);}
.fyk-acc:disabled{opacity:.45;cursor:default;}
.fyk-acc>img{width:46px;height:46px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3));}
.fyk-acc-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;}
.fyk-acc-top{display:flex;align-items:baseline;gap:6px;min-width:0;flex-wrap:wrap;}
.fyk-acc-name{font-size:13px;font-weight:700;color:#f1dfc4;line-height:1.25;}
.fyk-slot-tag{display:inline-flex;align-items:center;padding:1px 5px;border-radius:6px;border:1px solid rgba(224,178,108,.2);background:rgba(228,184,115,.06);color:#cbb18a;font-size:10px;line-height:1.45;white-space:nowrap;}
.fyk-acc-state{display:block;color:#ab9d88;font-size:11px;line-height:1.4;}
.fyk-acc.is-worn{border-color:rgba(244,197,120,.62);background:linear-gradient(180deg,rgba(44,50,47,.6),rgba(15,31,43,.74));box-shadow:inset 0 0 0 1px rgba(244,197,120,.1);}
.fyk-acc.is-worn .fyk-acc-state{color:#f0c887;}
.fyk-acc.is-locked{opacity:.58;}
.fyk-acc.is-locked .fyk-acc-name{color:#c9bca7;}
.fyk-look-now{margin:-2px 0 7px;color:#bfad92;font-size:11.5px;line-height:1.55;font-variant-numeric:tabular-nums;}
.fyk-headwear-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px;padding:6px 8px 6px 10px;border-radius:10px;border:1px solid rgba(213,168,103,.14);background:rgba(10,23,37,.4);font-size:11.5px;color:#cbbca5;}
.fyk-headwear-row>span{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;min-width:0;}
.fyk-headwear-row b{color:#f0dec4;font-size:12px;font-weight:600;}
.fyk-headwear-row em{font-style:normal;color:#d8b47c;}
.fyk-mini-btn{appearance:none;cursor:pointer;flex:none;padding:3px 9px;border-radius:7px;border:1px solid rgba(224,177,108,.25);background:rgba(8,21,35,.4);color:#d9c7ac;font:inherit;font-size:11px;line-height:1.5;white-space:nowrap;}
.fyk-mini-btn:hover:not(:disabled){border-color:rgba(244,196,119,.58);background:rgba(21,42,59,.82);color:#ffe8be;}
.fyk-mini-btn:disabled{opacity:.45;cursor:default;}
.fyk-shop-name-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.fyk-shop-name-row b{display:inline;}
.fyk-shop-subhead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:15px 2px 7px;padding-top:12px;border-top:1px solid rgba(219,177,112,.14);}
.fyk-shop-subhead h3{margin:0;font-family:"STSong","Songti SC","SimSun",serif;font-size:16px;font-weight:700;letter-spacing:.06em;color:#f1dfc3;white-space:nowrap;}
.fyk-shop-subhead small{color:#9f9483;font-size:10.5px;line-height:1.45;text-align:right;}
.fyk-shop-item.is-outfit>img{width:52px;height:52px;}
.fyk-log-list{display:flex;flex-direction:column;gap:6px;}
.fyk-log-row{padding:8px 10px;border-radius:10px;background:rgba(7,19,31,.57);border:1px solid rgba(211,168,101,.1);}
.fyk-log-main{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap;font-size:12px;color:#e9d8be;}
.fyk-log-main b{font-weight:700;color:#f4dfbc;}
.fyk-log-main em{font-style:normal;color:#e6b772;font-size:11px;}
.fyk-log-main time{margin-left:auto;color:#998f80;font-size:11px;font-variant-numeric:tabular-nums;}
.fyk-log-note{margin:4px 0 0;color:#b9aa94;font-size:12px;line-height:1.55;}
.fyk-shop-banner,.fyk-kitchen-banner{position:relative;overflow:hidden;border-radius:14px;border:1px solid rgba(226,187,124,.2);background-size:cover;background-position:center;margin-bottom:12px;isolation:isolate;}
.fyk-shop-banner{height:104px;background-position:center 56%;}
.fyk-kitchen-banner{height:120px;background-position:68% center;}
.fyk-shop-banner::after,.fyk-kitchen-banner::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(4,12,22,.88),rgba(4,12,22,.42) 65%,rgba(4,12,22,.08)),linear-gradient(0deg,rgba(4,10,18,.63),transparent 55%);}
.fyk-banner-copy{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;padding:13px 15px;}
.fyk-banner-copy h2{margin:0;font-family:"STSong","Songti SC","SimSun",serif;font-size:20px;letter-spacing:.08em;color:#f5e5ca;}
.fyk-banner-copy p{margin:4px 0 0;color:#d0c0a8;font-size:12px;}
.fyk-shop-list{display:flex;flex-direction:column;gap:8px;}
.fyk-shop-item{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:13px;border:1px solid rgba(215,169,103,.15);background:rgba(10,23,37,.58);}
.fyk-shop-item>img{width:58px;height:58px;object-fit:contain;flex:none;}
.fyk-shop-info{flex:1;min-width:0;}
.fyk-shop-info b{display:block;color:#f0dec4;font-size:14px;font-weight:700;}
.fyk-shop-info small{display:block;margin-top:2px;color:#afa493;font-size:11.5px;line-height:1.5;}
.fyk-shop-info .fyk-shop-keeper{margin-top:3px;color:#d6b98b;}
.fyk-shop-info .fyk-shop-owned{margin-top:3px;color:#a79b88;}
.fyk-shop-buy{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;}
.fyk-price{display:inline-flex;align-items:center;gap:4px;color:#f0c986;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;}
.fyk-price img{width:17px;height:17px;object-fit:contain;}
.fyk-buy-btn{appearance:none;border:1px solid rgba(238,193,118,.38);background:rgba(222,170,88,.12);color:#ffe1ab;border-radius:8px;padding:5px 9px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;}
.fyk-buy-btn:hover:not(:disabled){background:rgba(222,170,88,.25);border-color:rgba(255,213,136,.8);}
.fyk-buy-btn:disabled{cursor:default;opacity:.53;border-color:rgba(180,150,112,.2);background:transparent;color:#bca990;}
.fyk-recipe-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:11px;}
.fyk-recipe{appearance:none;display:flex;align-items:center;gap:7px;min-width:0;padding:7px 8px;border-radius:12px;border:1px solid rgba(217,170,103,.15);background:rgba(10,23,37,.56);color:#e7d8c0;font:inherit;text-align:left;cursor:pointer;font-size:12.5px;font-weight:600;transition:border-color .16s,background .16s;}
.fyk-recipe>img{width:44px;height:44px;object-fit:contain;flex:none;}
.fyk-recipe:hover:not(:disabled){border-color:rgba(244,196,119,.56);background:rgba(21,42,59,.82);}
.fyk-recipe[aria-pressed="true"]{border-color:rgba(250,207,135,.76);background:linear-gradient(180deg,rgba(58,56,49,.55),rgba(20,37,47,.8));color:#ffe8c0;}
.fyk-recipe.is-short{opacity:.56;}
.fyk-recipe:disabled{opacity:.45;cursor:default;}
.fyk-recipe-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fyk-cook{border-radius:16px;border:1px solid rgba(224,173,102,.2);background:linear-gradient(180deg,rgba(18,35,50,.72),rgba(8,21,34,.75));padding:13px 14px 14px;position:relative;overflow:hidden;}
.fyk-cook-main{display:flex;gap:12px;align-items:center;}
.fyk-cook-icon{width:82px;height:82px;object-fit:contain;flex:none;filter:drop-shadow(0 5px 8px rgba(0,0,0,.35));}
.fyk-cook-copy{min-width:0;flex:1;}
.fyk-cook-copy h3{margin:0 0 4px;font-family:"STSong","Songti SC","SimSun",serif;font-size:19px;letter-spacing:.045em;color:#f6e4c6;}
.fyk-cook-copy p{margin:0 0 8px;color:#c7b8a1;font-size:12px;line-height:1.6;}
.fyk-cook-copy .fyk-recipe-tagline{color:#d9c39e;}
.fyk-cook-copy .fyk-recipe-desc{color:#bfb19d;line-height:1.7;}
.fyk-needs{display:flex;flex-wrap:wrap;gap:6px;}
.fyk-need{display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:7px;background:rgba(255,255,255,.045);border:1px solid rgba(221,179,114,.13);font-size:11.5px;color:#d7c5a8;}
.fyk-need.ok{color:#cfe0c3;border-color:rgba(175,209,154,.2);}
.fyk-need.no{color:#e0a798;border-color:rgba(221,133,110,.28);}
.fyk-kitchen-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:11px;}
.fyk-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 15px;border-radius:10px;border:1px solid rgba(243,195,118,.52);background:linear-gradient(180deg,rgba(236,185,104,.3),rgba(154,102,53,.25));color:#ffe9bf;font:inherit;font-size:13px;font-weight:700;letter-spacing:.03em;cursor:pointer;transition:background .16s,border-color .16s,transform .12s;}
.fyk-btn:hover:not(:disabled){background:linear-gradient(180deg,rgba(246,201,128,.45),rgba(166,112,59,.36));border-color:rgba(255,220,153,.9);}
.fyk-btn:active:not(:disabled){transform:translateY(1px);}
.fyk-btn:disabled{opacity:.43;cursor:default;}
.fyk-btn.ghost{border-color:rgba(214,171,104,.26);background:rgba(8,21,35,.36);color:#d9c7ac;font-weight:600;}
.fyk-btn.big{padding:10px 23px;font-size:14px;}
.fyk-settings{display:flex;flex-direction:column;gap:11px;padding-bottom:16px;}
.fyk-set-card{padding:12px 13px;border-radius:14px;border:1px solid rgba(217,170,103,.18);background:rgba(8,21,34,.56);}
.fyk-set-card h3{margin:0 0 4px;font-family:"STSong","Songti SC","SimSun",serif;font-size:16px;letter-spacing:.04em;color:#f2dfc1;}
.fyk-set-sub{margin:0 0 9px;color:#b9ab97;font-size:11.5px;line-height:1.6;}
.fyk-set-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 9px;}
.fyk-set-field{display:flex;flex-direction:column;gap:4px;min-width:0;color:#c7b89f;font-size:11.5px;line-height:1.35;}
.fyk-set-field>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fyk-set-input{appearance:textfield;width:100%;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid rgba(219,175,108,.23);background:rgba(4,13,24,.68);color:#f1dfc2;font:inherit;font-size:12.5px;font-variant-numeric:tabular-nums;}
.fyk-set-input::-webkit-inner-spin-button,.fyk-set-input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
.fyk-set-input:focus{outline:2px solid #ffd483;outline-offset:1px;}
.fyk-set-input:disabled{opacity:.5;}
.fyk-set-rate{display:flex;flex-direction:column;gap:4px;color:#c7b89f;font-size:11.5px;}
.fyk-set-rate .fyk-set-input{max-width:180px;}
.fyk-set-table{display:flex;flex-direction:column;gap:5px;}
.fyk-set-row{display:grid;grid-template-columns:minmax(76px,1.3fr) repeat(4,minmax(0,1fr));gap:5px;align-items:center;}
.fyk-set-head{color:#9f947f;font-size:10.5px;text-align:center;}
.fyk-set-row>span{color:#d5c4a9;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fyk-set-row .fyk-set-input{padding:5px 4px;text-align:center;}
.fyk-set-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}
.fyk-set-status{color:#d6b275;font-size:11.5px;line-height:1.5;}
.fyk-set-actions-main{display:flex;gap:8px;flex-wrap:wrap;}
@media(max-width:560px){.fyk-set-grid,.fyk-acc-grid{grid-template-columns:1fr;}.fyk-tabs button{gap:4px;padding-left:3px;padding-right:3px;font-size:12px;}}
.fyk-note{color:#cbb693;font-size:12px;line-height:1.65;margin:8px 0 0;}
.fyk-gauge-wrap{position:relative;padding-top:5px;}
.fyk-gauge{position:relative;height:22px;border-radius:99px;margin:14px 0 7px;background:linear-gradient(90deg,#355e75 0%,#4c7c8a 27%,#7d7861 36%,#c79855 43%,#ffe3a4 49%,#ffe9b4 52%,#ffe3a4 55%,#c79855 61%,#a46241 68%,#6e3a32 81%,#47252a 100%);border:1px solid rgba(255,225,171,.45);box-shadow:inset 0 2px 5px rgba(0,0,0,.34),0 0 18px rgba(229,177,94,.11);}
.fyk-gauge-marker{position:absolute;left:0;top:-7px;width:4px;height:36px;transform:translateX(-50%);border-radius:4px;background:#fff8e5;box-shadow:0 0 14px #ffe09a,0 0 4px #fff;will-change:left;}
.fyk-gauge-labels{display:flex;justify-content:space-between;gap:4px;color:#9d9486;font-size:11.5px;}
.fyk-gauge-labels span:nth-child(2){color:#e4b86f;}
.fyk-gauge-legend{margin:4px 0 0;color:#b8aa94;font-size:11.5px;line-height:1.5;text-align:center;}
.fyk-flame-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px;}
.fyk-flame{width:36px;height:36px;object-fit:contain;flex:none;}
.fyk-judging{min-height:112px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:9px;color:#d8bd90;font-size:13px;}
.fyk-judging .fyk-flame{width:52px;height:52px;animation:fykFlamePulse 1.2s ease-in-out infinite;}
.fyk-result{display:flex;align-items:center;gap:14px;min-height:106px;}
.fyk-result>img.fyk-stamp{width:88px;height:88px;object-fit:contain;flex:none;}
.fyk-result-copy{min-width:0;flex:1;}
.fyk-result-copy h3{margin:0 0 4px;font-family:"STSong","Songti SC","SimSun",serif;font-size:19px;color:#ffe5b6;letter-spacing:.04em;}
.fyk-result-copy p{margin:3px 0;color:#d0bea4;font-size:12px;line-height:1.55;}
.fyk-result-copy .fyk-result-dish{display:flex;align-items:center;gap:8px;color:#f1d7a7;}
.fyk-result-copy .fyk-result-verdict{color:#efd19b;font-size:12.5px;line-height:1.65;}
.fyk-result-dish img{width:52px;height:52px;object-fit:contain;}
.fyk-potation{position:absolute;right:-24px;bottom:-36px;width:175px;opacity:.09;pointer-events:none;user-select:none;}
.fyk-toast{position:absolute;right:20px;bottom:18px;z-index:35;max-width:min(390px,70%);padding:10px 14px;border-radius:11px;background:rgba(8,20,32,.97);border:1px solid rgba(233,187,110,.4);color:#f2dcba;box-shadow:0 12px 28px rgba(0,0,0,.48);font-size:12.5px;line-height:1.55;animation:fykEnter .22s ease both;}
.fyk-toast.error{border-color:rgba(230,138,111,.68);color:#ffd5c7;}
.fyk-modal-mask{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,7,12,.72);backdrop-filter:blur(5px);}
.fyk-modal{width:min(390px,100%);max-height:94%;overflow:auto;padding:20px;border-radius:18px;border:1px solid rgba(243,200,128,.5);background:linear-gradient(160deg,#172a3d,#0a1727);box-shadow:0 26px 55px rgba(0,0,0,.55);animation:fykEnter .22s ease both;}
.fyk-modal-top{display:flex;align-items:center;gap:12px;}
.fyk-modal-top>img{width:78px;height:78px;object-fit:contain;flex:none;}
.fyk-modal h3{margin:0 0 4px;font-family:"STSong","Songti SC","SimSun",serif;font-size:20px;letter-spacing:.04em;color:#ffe5b7;}
.fyk-modal small{color:#d1ad74;font-size:12px;}
.fyk-modal p{margin:9px 0 0;color:#c9b9a4;font-size:12.5px;line-height:1.65;}
.fyk-field-label{display:block;margin:14px 0 5px;color:#d9c3a0;font-size:12px;}
.fyk-note-input{display:block;width:100%;resize:vertical;min-height:68px;padding:9px 10px;border-radius:10px;border:1px solid rgba(214,172,105,.3);background:rgba(4,14,25,.6);color:#f1e3cc;font:inherit;font-size:12.5px;line-height:1.6;}
.fyk-note-input:focus{outline:2px solid rgba(236,193,118,.55);outline-offset:1px;}
.fyk-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:14px;}
.fyk-loading-page{display:flex;align-items:center;justify-content:center;background:#050b12;}
.fyk-loading{display:flex;align-items:center;flex-direction:column;gap:11px;text-align:center;color:#cdb793;font-size:13px;}
.fyk-spinner{width:30px;height:30px;border-radius:50%;border:2px solid rgba(237,196,124,.2);border-top-color:#e7ba72;animation:fykSpin 1s linear infinite;}
.fyk-error-card{max-width:430px;padding:25px 29px;border-radius:18px;border:1px solid rgba(223,171,101,.35);background:rgba(11,23,36,.9);text-align:center;}
.fyk-error-card h2{margin:0 0 7px;font-family:"STSong","Songti SC","SimSun",serif;font-size:21px;color:#f0ddbf;}
.fyk-error-card p{margin:0 0 16px;font-size:12.5px;line-height:1.7;color:#bcb19f;}
@keyframes fykEnter{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes fykBubbleIn{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:none}}
@keyframes fykFlamePulse{0%,100%{transform:scale(.94);opacity:.72}50%{transform:scale(1.08);opacity:1}}
@keyframes fykSpin{to{transform:rotate(360deg)}}
@media(max-width:1180px){.fyk-brand p{display:none}.fyk-brand h1{font-size:18px}.fyk-panel{padding-left:20px;padding-right:20px}.fyk-stat{padding:5px 6px;min-width:0}.fyk-stat small{font-size:9px}}
@media(max-width:900px){.fyk-page{padding:9px}.fyk-shell{grid-template-columns:1fr;grid-template-rows:minmax(360px,50vh) auto;overflow:auto}.fyk-stage{min-height:360px}.fyk-panel{border-left:0;border-top:1px solid rgba(220,180,115,.22);min-height:490px}}
@media(prefers-reduced-motion:reduce){.fyk-toast,.fyk-modal{animation:none!important}.fyk-judging .fyk-flame{animation:none}.fyk-dish,.fyk-btn,.fyk-character-hit,.fyk-live2d-canvas{transition:none}}
`

    function panelIcon() {
      return h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 11h16c-.8 5.1-3.2 8-8 8s-7.2-2.9-8-8z' }),
        h('path', { d: 'M3 11h18' }),
        h('path', { d: 'M9 7.2c-1.1-1.2 1.2-2.1 0-3.5' }),
        h('path', { d: 'M14 7.2c-1.1-1.2 1.2-2.1 0-3.5' }))
    }

    function asset(name) {
      return `${API}/asset/${name}`
    }

    function makeRequestId() {
      try { if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID() }
      catch { /* fall through */ }
      return `r-${Date.now()}-${Math.random().toString(36).slice(2)}`
    }

    async function readJsonResponse(response) {
      let payload = null
      try { payload = await response.json() } catch { /* not JSON */ }
      if (!response.ok || (payload && payload.ok === false)) {
        throw new Error((payload && payload.error) || `HTTP ${response.status}`)
      }
      return payload
    }

    async function fetchJson(pathname) {
      return readJsonResponse(await fetch(`${API}${pathname}`, { credentials: 'same-origin', cache: 'no-store' }))
    }

    async function postJson(pathname, body) {
      const payload = await readJsonResponse(await fetch(`${API}${pathname}`, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }))
      if (!payload || payload.ok !== true) throw new Error((payload && payload.error) || T('actionFailed'))
      return payload
    }

    async function postAction(body) {
      return postJson('/api/action', body)
    }

    function T(key, vars) {
      let value = tt(key)
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          value = value.split(`{${name}}`).join(String(replacement))
        }
      }
      return value
    }

    function quotaNumber(value) {
      return Math.max(0, Math.round(Number(value) || 0)).toLocaleString('en-US')
    }

    function compactTokens(value) {
      const n = Math.max(0, Number(value) || 0)
      if (n >= 100000000) return `${(n / 100000000).toFixed(1).replace(/\.0$/, '')}亿`
      if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, '')}万`
      return String(Math.round(n))
    }

    function formatLogTime(iso) {
      const date = new Date(iso)
      if (Number.isNaN(date.getTime())) return ''
      return date.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
    }

    function resolveLight(setting, lighting) {
      if (setting !== 'auto') return LIGHT_IDS.includes(setting) ? setting : 'night'
      if (lighting && AUTO_LIGHT_IDS.includes(lighting.current)) return lighting.current
      // Old bootstrap responses may not carry `lighting`; keep a local-clock fallback.
      const hour = new Date().getHours()
      if (hour >= 5 && hour < 10) return 'morning'
      if (hour >= 10 && hour < 16) return 'day'
      if (hour >= 16 && hour < 19) return 'sunset'
      return 'night'
    }

    function formatLightClock(timestamp) {
      const date = new Date(Number(timestamp) + 8 * 60 * 60 * 1000)
      if (Number.isNaN(date.getTime())) return ''
      return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`
    }

    function initialLight() {
      try {
        const raw = localStorage.getItem(LIGHT_KEY)
        if (raw && LIGHT_IDS.includes(raw)) return raw
      } catch { /* ignore */ }
      return 'auto'
    }

    function ingredientName(catalog, id) {
      const found = catalog.ingredients.find(item => item.id === id)
      return found ? found.name : id
    }

    function missingFor(recipe, inventory) {
      const missing = []
      for (const [id, need] of Object.entries(recipe.needs)) {
        const have = Math.max(0, Number(inventory[id]) || 0)
        if (have < need) missing.push({ id, need, have, gap: need - have })
      }
      return missing
    }

    function qualityFor(catalog, id) {
      return catalog.qualities.find(q => q.id === id) || catalog.qualities[catalog.qualities.length - 1]
    }

    function heatQualityId(position) {
      const offset = Math.max(0, Math.min(100, Number(position))) - 52
      const distance = Math.abs(offset)
      if (distance <= 6) return 'perfect'
      if (distance <= 16) return 'ok'
      return offset < 0 ? 'soft' : 'crust'
    }

    function useKitchenData() {
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const [reloadKey, setReloadKey] = useState(0)
      useEffect(() => {
        let stopped = false
        let timer = null
        async function pull() {
          try {
            const next = await fetchJson('/api/bootstrap')
            if (stopped) return
            setData(previous => {
              if (previous && Number.isFinite(previous.revision) && Number.isFinite(next.revision) && next.revision < previous.revision) {
                return previous
              }
              return next
            })
            setError(null)
          } catch (err) {
            if (stopped) return
            setError(err && err.message ? err.message : String(err))
          }
        }
        void pull()
        timer = setInterval(() => {
          if (document.visibilityState !== 'hidden') void pull()
        }, 20000)
        const onVisibility = () => { if (document.visibilityState === 'visible') void pull() }
        const onFocus = () => { void pull() }
        document.addEventListener('visibilitychange', onVisibility)
        window.addEventListener('focus', onFocus)
        return () => {
          stopped = true
          clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisibility)
          window.removeEventListener('focus', onFocus)
        }
      }, [reloadKey])
      return { data, setData, error, reload: () => setReloadKey(k => k + 1) }
    }

    function KitchenLoading({ error, reload }) {
      if (error) {
        return h('div', { className: 'fyk-page fyk-loading-page' },
          h('style', null, CSS),
          h('div', { className: 'fyk-error-card' },
            h('h2', null, T('loadFailTitle')),
            h('p', null, T('loadFailHint')),
            h('p', { style: { color: '#c9927e', fontSize: '11px' } }, error),
            h('button', { type: 'button', className: 'fyk-btn', onClick: reload }, T('retry'))))
      }
      return h('div', { className: 'fyk-page fyk-loading-page' },
        h('style', null, CSS),
        h('div', { className: 'fyk-loading' }, h('span', { className: 'fyk-spinner' }), h('span', null, T('loading'))))
    }

    function QualityTag({ catalog, qualityId }) {
      const quality = qualityFor(catalog, qualityId)
      return h('span', { className: 'fyk-dish-quality' },
        quality ? h('img', { src: asset(quality.stamp), alt: '', 'aria-hidden': true }) : null,
        quality ? quality.name : qualityId)
    }

    function SettingsPanel({ data, busy, onSave, onNotify }) {
      const initial = data.config || data.configDefaults
      const serverKey = JSON.stringify(initial)
      const [form, setForm] = useState(() => JSON.parse(serverKey))
      useEffect(() => { setForm(JSON.parse(serverKey)) }, [serverKey])
      const dirty = JSON.stringify(form) !== serverKey
      const ingredients = data.catalog.ingredients || []
      const recipes = data.catalog.recipes || []
      const sellableOutfits = (data.catalog.outfits || []).filter(item => item.sellable)

      function setPrice(section, id, value) {
        setForm(current => ({ ...current, [section]: { ...current[section], [id]: value } }))
      }
      function setNeed(recipeId, itemId, value) {
        setForm(current => ({
          ...current,
          recipeNeeds: {
            ...current.recipeNeeds,
            [recipeId]: { ...current.recipeNeeds[recipeId], [itemId]: value },
          },
        }))
      }
      function setHour(id, value) {
        setForm(current => ({ ...current, lightSchedule: { ...current.lightSchedule, [id]: value } }))
      }
      function save() {
        if (busy) return
        if (!dirty) { onNotify('info', T('settings.noChanges')); return }
        const hours = ['morning', 'day', 'sunset', 'night'].map(id => form.lightSchedule[id])
        if (!hours.every((hour, index) => Number.isInteger(hour) && hour >= 0 && hour <= 23 && (index === 0 || hour > hours[index - 1]))) {
          onNotify('error', T('settings.lightOrder'))
          return
        }
        void onSave(form)
      }

      const priceGroup = (section, title, items) => h('section', { className: 'fyk-set-card' },
        h('h3', null, title),
        h('div', { className: 'fyk-set-grid' }, items.map(item => h('label', { key: item.id, className: 'fyk-set-field' },
          h('span', null, item.name),
          h('input', {
            className: 'fyk-set-input', type: 'number', min: 0, max: 1000000, step: 1, disabled: busy,
            value: form[section][item.id], 'aria-label': T('settings.priceField', { name: item.name }),
            onChange: event => setPrice(section, item.id, Number(event.target.value)),
          })))))

      return h('div', { className: 'fyk-settings' },
        h('section', { className: 'fyk-set-card' },
          h('h3', null, T('settings.title')),
          h('p', { className: 'fyk-set-sub' }, T('settings.sub')),
          h('label', { className: 'fyk-set-rate' },
            h('span', null, T('settings.tokenRate')),
            h('input', {
              className: 'fyk-set-input', type: 'number', min: 1, max: 10000000, step: 1, disabled: busy,
              value: form.tokensPerTicket,
              onChange: event => setForm(current => ({ ...current, tokensPerTicket: Number(event.target.value) })),
            }),
            h('small', null, T('settings.tokenHint')))),
        h('section', { className: 'fyk-set-card' },
          h('h3', null, T('settings.recipes')),
          h('p', { className: 'fyk-set-sub' }, T('settings.recipeHint')),
          h('div', { className: 'fyk-set-table' },
            h('div', { className: 'fyk-set-row fyk-set-head' },
              h('span', { 'aria-hidden': true }, ''),
              ingredients.map(item => h('span', { key: item.id }, item.name))),
            recipes.map(recipe => h('div', { key: recipe.id, className: 'fyk-set-row' },
              h('span', null, recipe.name),
              ingredients.map(item => h('input', {
                key: item.id, className: 'fyk-set-input', type: 'number', min: 0, max: 99, step: 1, disabled: busy,
                value: form.recipeNeeds?.[recipe.id]?.[item.id] ?? 0,
                'aria-label': T('settings.needField', { recipe: recipe.name, ingredient: item.name }),
                onChange: event => setNeed(recipe.id, item.id, Number(event.target.value)),
              })))))),
        priceGroup('ingredientPrices', T('settings.ingredients'), ingredients),
        sellableOutfits.length ? priceGroup('outfitPrices', T('settings.outfits'), sellableOutfits) : null,
        h('section', { className: 'fyk-set-card' },
          h('h3', null, T('settings.lighting')),
          h('p', { className: 'fyk-set-sub' }, T('settings.lightingHint')),
          h('div', { className: 'fyk-set-grid' },
            ['morning', 'day', 'sunset', 'night'].map(id => h('label', { key: id, className: 'fyk-set-field' },
              h('span', null, T('settings.hourField', { name: T(`light.${id}`) })),
              h('input', {
                className: 'fyk-set-input', type: 'number', min: 0, max: 23, step: 1, disabled: busy,
                value: form.lightSchedule[id],
                onChange: event => setHour(id, Number(event.target.value)),
              }))))),
        h('p', { className: 'fyk-note' }, T('settings.impact')),
        h('div', { className: 'fyk-set-actions' },
          h('span', { className: 'fyk-set-status', role: 'status' }, dirty ? T('settings.unsaved') : ''),
          h('div', { className: 'fyk-set-actions-main' },
            h('button', { type: 'button', className: 'fyk-btn ghost', disabled: busy, onClick: () => setForm(JSON.parse(JSON.stringify(data.configDefaults || initial))) }, T('settings.reset')),
            h('button', { type: 'button', className: 'fyk-btn', disabled: busy, onClick: save }, busy ? T('settings.saving') : T('settings.save')))))
    }

    function BagPanel({ data, onServe, onEquipOutfit, onToggleHeadwear, goKitchen, goShop, busy }) {
      const { catalog } = data
      const outfits = catalog.outfits || []
      const sellableOutfits = outfits.filter(item => item.sellable)
      const ownedOutfits = data.appearance?.ownedOutfits || []
      const currentOutfitId = data.appearance?.outfit || 'default'
      const currentOutfit = outfits.find(item => item.id === currentOutfitId) || outfits[0]
      const showHeadwear = data.appearance?.showHeadwear !== false
      const hasHeadwear = Boolean(currentOutfit?.headwear)
      const cards = []
      for (const recipe of catalog.recipes) {
        for (const quality of catalog.qualities) {
          const count = Math.max(0, Number(data.dishes[recipe.id]?.[quality.id]) || 0)
          if (count > 0) cards.push({ recipe, quality, count })
        }
      }
      const totalDishes = cards.reduce((n, card) => n + card.count, 0)
      const dishList = cards.length
        ? h('div', { className: 'fyk-dishes' }, cards.map(card => h('button', {
          key: `${card.recipe.id}-${card.quality.id}`, type: 'button', className: 'fyk-dish', disabled: busy,
          onClick: () => onServe({ dishId: card.recipe.id, quality: card.quality.id }),
        },
        h('span', { className: 'fyk-dish-count' }, `×${card.count}`),
        h('img', { src: asset(card.quality.id === 'crust' ? 'food/dish-scorched.png' : card.recipe.icon), alt: '', 'aria-hidden': true }),
        h('span', { className: 'fyk-dish-name' }, card.recipe.name),
        h(QualityTag, { catalog, qualityId: card.quality.id }),
        h('span', { className: 'fyk-dish-cta' }, T('bag.serve')))))
        : h('div', { className: 'fyk-empty' },
          T('bag.emptyDishes'), h('br'),
          h('button', { type: 'button', className: 'fyk-btn ghost', onClick: goKitchen }, T('tab.kitchen')))

      const wardrobeSection = outfits.length
        ? h('div', { className: 'fyk-section' },
          h('div', { className: 'fyk-section-head' },
            h('h2', null, T('bag.wardrobe')),
            h('small', null, T('bag.wardrobeMeta', { owned: ownedOutfits.length, total: sellableOutfits.length }))),
          h('p', { className: 'fyk-look-now' }, T('bag.lookNow', { outfit: currentOutfit ? currentOutfit.name : '' })),
          h('div', { className: 'fyk-headwear-row' },
            h('span', null,
              h('b', null, T('bag.headwear')),
              h('em', null, hasHeadwear
                ? T(showHeadwear ? 'bag.headwearShown' : 'bag.headwearHidden', { name: currentOutfit.headwearName || '' })
                : T('bag.headwearNone'))),
            hasHeadwear
              ? h('button', {
                type: 'button', className: 'fyk-mini-btn', disabled: busy,
                onClick: onToggleHeadwear,
              }, showHeadwear ? T('bag.headwearHide') : T('bag.headwearShow'))
              : null),
          h('div', { className: 'fyk-acc-grid' }, outfits.map(item => {
            const isDefault = item.id === 'default'
            const owned = isDefault || ownedOutfits.includes(item.id)
            const worn = currentOutfitId === item.id
            const stateText = !owned ? T('bag.outfitLockedState') : worn ? T('bag.outfitWornState') : T('bag.outfitOwnedState')
            return h('button', {
              key: item.id, type: 'button', disabled: busy,
              className: `fyk-acc${worn ? ' is-worn' : ''}${owned ? '' : ' is-locked'}`,
              'aria-pressed': worn ? 'true' : 'false',
              onClick: () => { if (owned) onEquipOutfit(item); else goShop() },
            },
            h('img', { src: asset(item.icon), alt: '', 'aria-hidden': true }),
            h('span', { className: 'fyk-acc-body' },
              h('span', { className: 'fyk-acc-top' },
                h('b', { className: 'fyk-acc-name' }, item.name),
                h('small', { className: 'fyk-slot-tag' }, isDefault ? T('bag.defaultOutfitTag') : (item.code || item.id))),
              h('span', { className: 'fyk-acc-state' }, stateText)))
          })))
        : null

      const ingredientList = h('div', { className: 'fyk-ing-grid' }, catalog.ingredients.map(item => {
        const count = Math.max(0, Number(data.inventory[item.id]) || 0)
        return h('div', { key: item.id, className: `fyk-ing${count === 0 ? ' is-zero' : ''}` },
          h('img', { src: asset(item.icon), alt: '', 'aria-hidden': true }),
          h('div', null, h('b', null, item.name), h('span', null, `×${count}`)))
      }))

      const logs = data.mealLog.length
        ? h('div', { className: 'fyk-log-list' }, data.mealLog.map(entry => h('div', { key: entry.id, className: 'fyk-log-row' },
          h('div', { className: 'fyk-log-main' },
            h('b', null, entry.dishName), h('em', null, entry.qualityName), h('time', null, formatLogTime(entry.at))),
          entry.note ? h('p', { className: 'fyk-log-note' }, T('bag.noteShown', { note: entry.note })) : null)))
        : h('div', { className: 'fyk-empty' }, T('bag.logEmpty'))

      return h(React.Fragment, null,
        h('div', { className: 'fyk-section' },
          h('div', { className: 'fyk-section-head' }, h('h2', null, T('bag.dishes')), h('small', null, `${totalDishes} 份`)),
          dishList),
        wardrobeSection,
        h('div', { className: 'fyk-section' },
          h('div', { className: 'fyk-section-head' }, h('h2', null, T('bag.ingredients'))),
          ingredientList),
        h('div', { className: 'fyk-section' },
          h('div', { className: 'fyk-section-head' }, h('h2', null, T('bag.log')), h('small', null, data.mealLog.length ? `${data.mealLog.length} 条` : '')),
          logs))
    }

    function ShopPanel({ data, onBuy, onBuyOutfit, onEquipOutfit, busy }) {
      const { catalog } = data
      const outfits = (catalog.outfits || []).filter(item => item.sellable)
      const ownedOutfits = data.appearance?.ownedOutfits || []
      const currentOutfitId = data.appearance?.outfit || 'default'
      const ingredientList = h('div', { className: 'fyk-shop-list' }, catalog.ingredients.map(item => {
        const count = Math.max(0, Number(data.inventory[item.id]) || 0)
        const canAfford = data.wallet.balance >= item.price
        return h('div', { key: item.id, className: 'fyk-shop-item' },
          h('img', { src: asset(item.icon), alt: '' , 'aria-hidden': true }),
          h('div', { className: 'fyk-shop-info' },
            h('b', null, item.name), h('small', null, item.desc),
            item.keeperNote ? h('small', { className: 'fyk-shop-keeper' }, item.keeperNote) : null,
            h('small', { className: 'fyk-shop-owned' }, T('shop.owned', { n: count }))),
          h('div', { className: 'fyk-shop-buy' },
            h('span', { className: 'fyk-price' }, h('img', { src: asset('ui/ticket.png'), alt: '', 'aria-hidden': true }), item.price),
            h('button', {
              type: 'button', className: 'fyk-buy-btn', disabled: busy || !canAfford,
              title: canAfford ? '' : T('shop.insufficient'), onClick: () => onBuy(item),
            }, canAfford ? T('shop.buy') : T('shop.insufficient'))))
      }))

      const outfitList = outfits.length
        ? h(React.Fragment, null,
          h('div', { className: 'fyk-shop-subhead' },
            h('h3', null, T('shop.outfitHeading')),
            h('small', null, T('shop.outfitSub'))),
          h('div', { className: 'fyk-shop-list' }, outfits.map(item => {
            const owned = ownedOutfits.includes(item.id)
            const worn = currentOutfitId === item.id
            const canAfford = data.wallet.balance >= item.price
            const buttonLabel = worn
              ? T('shop.outfitWearing')
              : owned
                ? T('shop.outfitWear')
                : canAfford
                  ? T('shop.buyOutfit')
                  : T('shop.insufficient')
            return h('div', { key: item.id, className: 'fyk-shop-item is-outfit' },
              h('img', { src: asset(item.icon), alt: '', 'aria-hidden': true }),
              h('div', { className: 'fyk-shop-info' },
                h('div', { className: 'fyk-shop-name-row' },
                  h('b', null, item.name),
                  h('small', { className: 'fyk-slot-tag' }, item.code || item.id)),
                h('small', null, `${item.styleTag ? `${item.styleTag} · ` : ''}${item.desc}`),
                item.keeperNote ? h('small', { className: 'fyk-shop-keeper' }, item.keeperNote) : null,
                owned ? h('small', { className: 'fyk-shop-owned' }, T('shop.outfitOwnedSmall')) : null),
              h('div', { className: 'fyk-shop-buy' },
                h('span', { className: 'fyk-price' }, h('img', { src: asset('ui/ticket.png'), alt: '', 'aria-hidden': true }), item.price),
                h('button', {
                  type: 'button', className: 'fyk-buy-btn',
                  disabled: busy || worn || (!owned && !canAfford),
                  title: !owned && !canAfford ? T('shop.insufficient') : '',
                  onClick: () => { if (owned) onEquipOutfit(item); else onBuyOutfit(item) },
                }, buttonLabel)))
          })))
        : null

      return h(React.Fragment, null,
        h('div', { className: 'fyk-shop-banner', style: { backgroundImage: `url("${asset('bg/shelf.png')}")` } },
          h('div', { className: 'fyk-banner-copy' }, h('h2', null, T('shop.banner')), h('p', null, T('shop.sub')))),
        ingredientList,
        outfitList)
    }

    function KitchenPanel({ data, selectedRecipeId, onSelectRecipe, cook, onStart, onStop, onGoBag, onGoShop, busy, light }) {
      const { catalog } = data
      const recipe = catalog.recipes.find(item => item.id === selectedRecipeId) || catalog.recipes[0]
      const quality = cook.result ? qualityFor(catalog, cook.result.quality) : null
      const selectedMissing = missingFor(recipe, data.inventory)
      const canStart = selectedMissing.length === 0 && !busy
      const resultCanAgain = missingFor(recipe, data.inventory).length === 0 && !busy
      const phasesLocked = cook.phase === 'heating' || cook.phase === 'judging'
      const flameFor = value => value < 36 ? 'ui/flame-small.png' : value < 70 ? 'ui/flame-medium.png' : 'ui/flame-high.png'
      let body = null
      if (cook.phase === 'idle') {
        body = h('div', { className: 'fyk-cook' },
          h('img', { className: 'fyk-potation', src: asset('fx/pot.png'), alt: '' , 'aria-hidden': true }),
          h('div', { className: 'fyk-cook-main' },
            h('img', { className: 'fyk-cook-icon', src: asset(recipe.icon), alt: '' }),
            h('div', { className: 'fyk-cook-copy' },
              h('h3', null, recipe.name),
              h('p', { className: 'fyk-recipe-tagline' }, recipe.tagline),
              recipe.desc ? h('p', { className: 'fyk-recipe-desc' }, recipe.desc) : null,
              h('div', { className: 'fyk-needs' }, Object.entries(recipe.needs).map(([id, need]) => {
                const have = Math.max(0, Number(data.inventory[id]) || 0)
                return h('span', { key: id, className: `fyk-need ${have >= need ? 'ok' : 'no'}` },
                  `${ingredientName(catalog, id)} ${T('kitchen.have', { n: have })} / ${T('kitchen.need', { n: need })}`)
              })))),
          h('div', { className: 'fyk-kitchen-actions' },
            h('button', { type: 'button', className: 'fyk-btn big', disabled: !canStart, onClick: onStart }, T('kitchen.start')),
            selectedMissing.length
              ? h('span', { className: 'fyk-note' }, T('kitchen.missing', { name: ingredientName(catalog, selectedMissing[0].id), n: selectedMissing[0].gap }))
              : h('span', { className: 'fyk-note' }, T('kitchen.canCook')),
            selectedMissing.length
              ? h('button', { type: 'button', className: 'fyk-btn ghost', disabled: busy, onClick: onGoShop }, T('kitchen.goShop'))
              : null))
      } else if (cook.phase === 'heating') {
        body = h('div', { className: 'fyk-cook' },
          h('div', { className: 'fyk-cook-main' },
            h('img', { className: 'fyk-cook-icon', src: asset(recipe.icon), alt: '' }),
            h('div', { className: 'fyk-cook-copy' },
              h('h3', null, recipe.name),
              recipe.watch ? h('p', { className: 'fyk-recipe-desc' }, recipe.watch) : null,
              h('p', { className: 'fyk-recipe-desc' }, T('kitchen.tip')))),
          h('div', { className: 'fyk-gauge-wrap' },
            h('div', {
              className: 'fyk-gauge', role: 'meter', 'aria-label': T('kitchen.heatAria'),
              'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(cook.pos),
              'aria-valuetext': T('kitchen.heatValue', { zone: qualityFor(catalog, heatQualityId(cook.pos)).name, n: Math.round(cook.pos) }),
              'aria-describedby': 'fyk-heat-legend',
            }, h('div', { className: 'fyk-gauge-marker', style: { left: `${cook.pos}%` } })),
            h('div', { className: 'fyk-gauge-labels' }, h('span', null, T('kitchen.under')), h('span', null, T('kitchen.perfectZone')), h('span', null, T('kitchen.over'))),
            h('p', { className: 'fyk-gauge-legend', id: 'fyk-heat-legend' }, T('kitchen.legend'))),
          h('div', { className: 'fyk-flame-row' },
            h('img', { className: 'fyk-flame', src: asset(flameFor(cook.pos)), alt: '', 'aria-hidden': true }),
            h('button', { type: 'button', className: 'fyk-btn big', disabled: busy, onClick: onStop }, T('kitchen.stop'))))
      } else if (cook.phase === 'judging') {
        body = h('div', { className: 'fyk-cook' },
          h('div', { className: 'fyk-judging', role: 'status' },
            h('img', { className: 'fyk-flame', src: asset('ui/flame-medium.png'), alt: '', 'aria-hidden': true }),
            h('span', null, T('kitchen.judging'))))
      } else {
        body = h('div', { className: 'fyk-cook' },
          h('img', { className: 'fyk-potation', src: asset('fx/pot.png'), alt: '' , 'aria-hidden': true }),
          h('div', { className: 'fyk-result' },
            h('img', { className: 'fyk-stamp', src: asset(quality.stamp), alt: '' , 'aria-hidden': true }),
            h('div', { className: 'fyk-result-copy' },
              h('h3', null, T('kitchen.resultTitle')),
              h('p', { className: 'fyk-result-dish' }, h('img', { src: asset(recipe.icon), alt: '' }), `${recipe.name} · ${quality.name}`),
              recipe.verdicts?.[quality.id] ? h('p', { className: 'fyk-result-verdict' }, recipe.verdicts[quality.id]) : null,
              h('p', null, quality.desc),
              h('p', null, T('kitchen.cookSaved')))),
          h('div', { className: 'fyk-kitchen-actions' },
            resultCanAgain
              ? h('button', { type: 'button', className: 'fyk-btn', disabled: !resultCanAgain, onClick: onStart }, T('kitchen.again'))
              : h('span', { className: 'fyk-note' }, T('kitchen.noIngredients')),
            h('button', { type: 'button', className: 'fyk-btn ghost', onClick: onGoBag }, T('kitchen.goBag')),
            !resultCanAgain ? h('button', { type: 'button', className: 'fyk-btn ghost', onClick: onGoShop }, T('kitchen.goShop')) : null))
      }
      return h(React.Fragment, null,
        h('div', { className: 'fyk-kitchen-banner', style: { backgroundImage: `url("${asset(`bg/kitchen-${light}.png`)}")` } },
          h('div', { className: 'fyk-banner-copy' }, h('h2', null, T('kitchen.banner')), h('p', null, T('kitchen.sub')))),
        h('div', { className: 'fyk-recipe-grid' }, catalog.recipes.map(item => {
          const missing = missingFor(item, data.inventory).length > 0
          return h('button', {
            key: item.id, type: 'button', className: `fyk-recipe${missing ? ' is-short' : ''}`,
            'aria-pressed': item.id === recipe.id ? 'true' : 'false', disabled: busy || phasesLocked,
            onClick: () => onSelectRecipe(item.id),
          }, h('img', { src: asset(item.icon), alt: '', 'aria-hidden': true }), h('span', { className: 'fyk-recipe-name' }, item.name))
        })),
        body)
    }

    function QuotaPanel({ data }) {
      const { wallet, quota } = data
      const today = quota?.today || {}
      const totals = quota?.totals || {}
      const days = Array.isArray(quota?.days) ? quota.days.slice().reverse() : []
      const rate = Math.max(1, Number(wallet.tokensPerTicket) || 1)
      const remaining = Math.max(0, Math.min(rate, Number(wallet.tokensToNextTicket) || 0))
      const progress = Math.max(0, Math.min(100, ((rate - remaining) / rate) * 100))
      const tile = (label, value, unit) => h('div', { className: 'fyk-quota-tile' },
        h('span', null, label), h('b', null, value), unit ? h('small', null, unit) : null)
      const row = (label, value, total = false) => h('div', { className: `fyk-quota-row${total ? ' is-total' : ''}` },
        h('span', null, label), h('b', null, quotaNumber(value)))
      return h('div', { className: 'fyk-quota' },
        h('div', { className: 'fyk-quota-hero' },
          h('div', { className: 'fyk-quota-balance' },
            h('img', { src: asset('ui/ticket.png'), alt: '' }),
            h('div', null,
              h('small', null, T('quota.balance')),
              h('div', null, h('strong', null, quotaNumber(wallet.balance)), h('em', null, T('wallet.ticket'))))),
          h('div', { className: 'fyk-quota-rollup' },
            h('span', null, `${T('quota.earned')} `, h('b', null, quotaNumber(wallet.earnedTotal))),
            h('span', null, `${T('quota.spent')} `, h('b', null, quotaNumber(wallet.spentTotal))))),
        h('section', { className: 'fyk-quota-card' },
          h('h3', null, T('quota.today')),
          h('p', { className: 'fyk-quota-sub' }, T('quota.todaySub')),
          h('div', { className: 'fyk-quota-tiles' },
            tile(T('quota.requests'), quotaNumber(today.apiRequests), T('quota.times')),
            tile(T('quota.effectiveTokens'), quotaNumber(today.effectiveTokens), T('quota.tokenUnit')),
            tile(T('quota.todayTickets'), quotaNumber(wallet.todayTickets), T('quota.cards')),
            tile(T('quota.nextTicket'), quotaNumber(wallet.tokensToNextTicket), T('quota.tokenUnit'))),
          h('div', { className: 'fyk-quota-meter', 'aria-hidden': true },
            h('i', { style: { width: `${progress.toFixed(1)}%` } })),
          h('div', { className: 'fyk-quota-meter-copy' },
            T('quota.nextProgress', { have: quotaNumber(rate - remaining), need: quotaNumber(rate) }))),
        h('section', { className: 'fyk-quota-card' },
          h('h3', null, T('quota.totals')),
          h('div', { className: 'fyk-quota-totals' },
            h('div', { className: 'fyk-quota-total' },
              h('small', null, T('quota.cumulativeRequests')),
              h('b', null, `${quotaNumber(totals.apiRequests)} ${T('quota.times')}`)),
            h('div', { className: 'fyk-quota-total' },
              h('small', null, T('quota.cumulativeEffective')),
              h('b', null, quotaNumber(totals.effectiveTokens))))),
        h('section', { className: 'fyk-quota-card' },
          h('h3', null, T('quota.detail')),
          h('p', { className: 'fyk-quota-sub' }, T('quota.detailCovered', {
            detailed: quotaNumber(today.detailedRequests), total: quotaNumber(today.apiRequests),
          })),
          h('div', { className: 'fyk-quota-breakdown' },
            row(T('quota.input'), today.inputTokens),
            row(T('quota.output'), today.outputTokens),
            row(T('quota.cacheRead'), today.cacheReadTokens),
            row(T('quota.cacheWrite'), today.cacheWriteTokens),
            row(T('quota.allTokens'), today.totalTokens, true)),
          h('p', { className: 'fyk-quota-detail-note' }, T('quota.detailLegacy'))),
        h('section', { className: 'fyk-quota-card' },
          h('h3', null, T('quota.days')),
          h('table', { className: 'fyk-quota-table' },
            h('thead', null, h('tr', null,
              h('th', null, T('quota.date')),
              h('th', null, T('quota.requestsShort')),
              h('th', null, T('quota.effectiveShort')))),
            h('tbody', null, days.length
              ? days.map(day => h('tr', { key: day.date },
                h('td', null, day.date),
                h('td', null, quotaNumber(day.apiRequests)),
                h('td', null, quotaNumber(day.effectiveTokens))))
              : h('tr', null, h('td', { colSpan: 3 }, '—'))))),
        h('p', { className: 'fyk-quota-foot' }, T('quota.foot')))
    }

    const UNIVERSAL_EXPRESSIONS = Object.freeze({
      E00_default: { overlay: null, fallback: 'char/E00_default.png' },
      E01_happy_blink: { overlay: 'expr_E01_happy_blink', fallback: 'char/E01_happy_blink.png' },
      E02_shy_blush: { overlay: 'expr_E02_shy_blush', fallback: 'char/E02_shy_blush.png' },
      E03_surprised: { overlay: 'expr_E03_surprised', fallback: 'char/E03_surprised.png' },
      E04_pout_hungry: { overlay: 'expr_E04_pout_hungry', fallback: 'char/E04_pout_hungry.png' },
      E05_sleepy: { overlay: 'expr_E05_sleepy', fallback: 'char/E05_sleepy.png' },
      E06_sparkle_excited: { overlay: 'expr_E06_sparkle_excited', fallback: 'char/E06_sparkle_excited.png' },
    })
    const TAP_EXPR_CYCLE = ['E01_happy_blink', 'E02_shy_blush', 'E06_sparkle_excited', 'E03_surprised']

    function exprForQuality(quality) {
      if (quality === 'perfect') return 'E01_happy_blink'
      if (quality === 'ok') return 'E06_sparkle_excited'
      if (quality === 'soft') return 'E04_pout_hungry'
      if (quality === 'crust') return 'E03_surprised'
      return 'E00_default'
    }

    const EMPTY_HIDE_SET = new Set()

    function UniversalLive2D({ exprId, showApron, outfit, showHeadwear, fallbackSrc, alt }) {
      const canvasRef = useRef(null)
      const [ready, setReady] = useState(false)
      const exprRef = useRef(exprId)
      const apronRef = useRef(Boolean(showApron))
      const outfitRef = useRef(outfit || null)
      const showHeadwearRef = useRef(showHeadwear !== false)
      const syncOutfitRef = useRef(null)
      const pointerRef = useRef({ x: 0, y: 0 })
      const reducedRef = useRef(false)
      exprRef.current = exprId
      apronRef.current = Boolean(showApron)
      outfitRef.current = outfit || null
      showHeadwearRef.current = showHeadwear !== false

      useEffect(() => {
        if (typeof syncOutfitRef.current === 'function') syncOutfitRef.current(outfit || null)
      }, [outfit?.id, outfit?.body, outfit?.headwear])

      useEffect(() => {
        const canvas = canvasRef.current
        const ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null
        if (!canvas || !ctx) return undefined
        let cancelled = false
        let raf = 0
        let outfitSeq = 0
        const imgs = {}
        const exprImgs = {}
        const outfitImgs = {}
        let crownPatchImg = null
        let resolvedOutfit = { id: 'default', bodyImg: null, headwearImg: null, hideSet: EMPTY_HIDE_SET }
        const eyeBuf = document.createElement('canvas')
        const eyeCtx = eyeBuf.getContext('2d')
        const tailBuf = document.createElement('canvas')
        const tailCtx = tailBuf.getContext('2d')
        const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
        const syncMotion = () => { reducedRef.current = Boolean(media && media.matches) }
        syncMotion()
        if (media) {
          if (typeof media.addEventListener === 'function') media.addEventListener('change', syncMotion)
          else if (typeof media.addListener === 'function') media.addListener(syncMotion)
        }
        const pointerMove = event => {
          const rect = canvas.getBoundingClientRect()
          if (!rect.width || !rect.height) return
          pointerRef.current.x = Math.max(-1, Math.min(1, (event.clientX - (rect.left + rect.width * 0.49)) / (rect.width * 0.42)))
          pointerRef.current.y = Math.max(-1, Math.min(1, (event.clientY - (rect.top + rect.height * 0.17)) / (rect.height * 0.36)))
        }
        const pointerReset = () => { pointerRef.current.x = 0; pointerRef.current.y = 0 }
        window.addEventListener('pointermove', pointerMove, { passive: true })
        window.addEventListener('blur', pointerReset)
        document.documentElement.addEventListener('pointerleave', pointerReset)

        function loadRelImage(rel) {
          if (!rel) return Promise.resolve(null)
          if (outfitImgs[rel]) return Promise.resolve(outfitImgs[rel])
          return new Promise(resolve => {
            const image = new Image()
            image.onload = () => { outfitImgs[rel] = image; resolve(image) }
            image.onerror = () => resolve(null)
            image.src = asset(rel)
          })
        }

        function syncOutfit(spec) {
          const seq = ++outfitSeq
          const hideSet = Array.isArray(spec?.hideLayers) && spec.hideLayers.length
            ? new Set(spec.hideLayers)
            : EMPTY_HIDE_SET
          if (!spec || !spec.body) {
            resolvedOutfit = { id: spec?.id || 'default', bodyImg: null, headwearImg: null, hideSet }
            return
          }
          const bodyCached = outfitImgs[spec.body] || null
          const hwCached = spec.headwear ? (outfitImgs[spec.headwear] || null) : null
          if (bodyCached && (!spec.headwear || hwCached)) {
            resolvedOutfit = { id: spec.id, bodyImg: bodyCached, headwearImg: hwCached, hideSet }
            return
          }
          Promise.all([loadRelImage(spec.body), loadRelImage(spec.headwear)]).then(([bodyImg, headwearImg]) => {
            if (cancelled || seq !== outfitSeq) return
            resolvedOutfit = {
              id: spec.id,
              bodyImg: bodyImg || null,
              headwearImg: headwearImg || null,
              hideSet: bodyImg ? hideSet : EMPTY_HIDE_SET,
            }
          })
        }
        syncOutfitRef.current = syncOutfit

        function start(meta) {
          syncOutfit(outfitRef.current)

          function drawLayer(name, dx = 0, dy = 0, rot = 0, px = null, py = null, alpha = 1) {
            if (alpha <= 0.001) return
            const info = meta.layers?.[name]
            const image = imgs[name]
            if (!info || !image) return
            ctx.save()
            ctx.globalAlpha = alpha
            const ox = px !== null ? px : info.x + info.w / 2
            const oy = py !== null ? py : info.y + info.h / 2
            ctx.translate(ox + dx, oy + dy)
            if (rot !== 0) ctx.rotate(rot * Math.PI / 180)
            ctx.drawImage(image, info.x - ox, info.y - oy, info.w, info.h)
            ctx.restore()
          }

          function drawHeadAlignedOverlay(image, by, hRot, hx, hy) {
            if (!image) return
            ctx.save()
            ctx.translate(hx, hy + by)
            ctx.rotate(hRot * Math.PI / 180)
            ctx.translate(-hx, -hy)
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
            ctx.restore()
          }

          function drawExprOverlay(name, hx, hy, by, hRot) {
            const info = meta.expressions?.[name]
            const image = exprImgs[name]
            if (!info || !image) return
            ctx.save()
            ctx.translate(hx, hy + by)
            ctx.rotate(hRot * Math.PI / 180)
            ctx.drawImage(image, info.x - hx, info.y - hy, info.w, info.h)
            ctx.restore()
          }

          function drawClippedEye(side, hx, hy, hRot, ex, ey, blinkOpen) {
            const whiteName = `eye_white_${side}`
            const irisName = `iris_${side}`
            const lashName = `eyelash_${side}`
            const white = meta.layers?.[whiteName]
            const iris = meta.layers?.[irisName]
            const whiteImage = imgs[whiteName]
            const irisImage = imgs[irisName]
            const lashImage = imgs[lashName]
            if (!white || !iris || !whiteImage || !irisImage || !eyeCtx) return

            const pad = 16
            const ew = white.w + pad * 2
            const eh = white.h + pad * 2
            if (eyeBuf.width !== ew || eyeBuf.height !== eh) {
              eyeBuf.width = ew
              eyeBuf.height = eh
            }
            eyeCtx.clearRect(0, 0, ew, eh)
            eyeCtx.save()
            eyeCtx.translate(pad, pad + white.h / 2)
            eyeCtx.scale(1, blinkOpen)
            eyeCtx.drawImage(whiteImage, 0, -white.h / 2, white.w, white.h)
            eyeCtx.restore()
            eyeCtx.save()
            eyeCtx.globalCompositeOperation = 'source-atop'
            eyeCtx.drawImage(irisImage, iris.x - white.x + pad + ex, iris.y - white.y + pad + ey, iris.w, iris.h)
            eyeCtx.restore()

            ctx.save()
            ctx.translate(hx, hy)
            ctx.rotate(hRot * Math.PI / 180)
            ctx.drawImage(eyeBuf, white.x - pad - hx, white.y - pad - hy)
            ctx.restore()

            if (lashImage) {
              const lash = meta.layers[lashName]
              ctx.save()
              ctx.translate(hx, hy)
              ctx.rotate(hRot * Math.PI / 180)
              const lpx = white.x + white.w / 2 - hx
              const lpy = white.y + white.h * 0.52 - hy
              ctx.translate(lpx, lpy)
              ctx.scale(1, 0.22 + 0.78 * blinkOpen)
              ctx.drawImage(lashImage, lash.x - hx - lpx, lash.y - hy - lpy, lash.w, lash.h)
              ctx.restore()
            }
          }

          function drawWhaleTail(dy, tailRot, tipFlex) {
            const info = meta.layers?.whale_tail
            const image = imgs.whale_tail
            if (!info || !image) return
            const px = 515
            const py = 535
            if (!tailCtx || (tailRot === 0 && tipFlex === 0)) {
              drawLayer('whale_tail', 0, dy, tailRot, px, py)
              return
            }
            const padY = 16
            const bw = info.w
            const bh = info.h + padY * 2
            if (tailBuf.width !== bw || tailBuf.height !== bh) {
              tailBuf.width = bw
              tailBuf.height = bh
            }
            tailCtx.clearRect(0, 0, bw, bh)
            const splitX = 190
            const span = Math.max(1, info.w - splitX)
            tailCtx.drawImage(image, 0, 0, splitX, info.h, 0, padY, splitX, info.h)
            for (let sx = splitX; sx < info.w; sx += 4) {
              const sw = Math.min(4, info.w - sx)
              const u = (sx + sw * 0.5 - splitX) / span
              const stripDy = u * u * tipFlex
              tailCtx.drawImage(image, sx, 0, sw, info.h, sx, padY + stripDy, sw, info.h)
            }
            ctx.save()
            ctx.translate(px, py + dy)
            if (tailRot !== 0) ctx.rotate(tailRot * Math.PI / 180)
            ctx.drawImage(tailBuf, info.x - px, info.y - padY - py)
            ctx.restore()
          }

          const t0 = performance.now()
          const frame = now => {
            if (cancelled) return
            try {
              const calm = reducedRef.current
              const t = (now - t0) / 1000
              const activeExpr = UNIVERSAL_EXPRESSIONS[exprRef.current]?.overlay || null
              ctx.clearRect(0, 0, canvas.width, canvas.height)
              ctx.save()

              const breath = calm ? 0 : Math.sin(t * 2.0)
              const sway = calm ? 0 : Math.sin(t * 1.35)
              const lag = calm ? 0 : Math.sin(t * 1.35 - 0.6)
              let blinkOpen = 1.0
              if (!calm && !activeExpr) {
                const cyc = t % 4.6
                if (cyc > 4.35) blinkOpen = Math.max(0.08, Math.abs(Math.cos(((cyc - 4.35) / 0.25) * Math.PI)))
              }

              const hx = 427
              const hy = 250
              const by = breath * 2.0
              const hRot = sway * 1.4
              const tailRot = calm ? 0 : Math.sin(t * 1.25 - 0.45) * 2.4
              const tailTipFlex = calm ? 0 : Math.sin(t * 1.25 - 1.25) * 8
              const armLRot = calm ? 0 : Math.sin(t * 1.6) * 1.5
              const armRRot = calm ? 0 : Math.sin(t * 2.1 - 0.5) * 3.8
              const ex = !calm ? pointerRef.current.x * 3.5 : 0
              const ey = !calm ? pointerRef.current.y * 2.2 : 0

              const hideSet = resolvedOutfit.hideSet || EMPTY_HIDE_SET
              const customBodyImg = resolvedOutfit.bodyImg
              const customHeadwearImg = resolvedOutfit.headwearImg
              const usingCustomBody = Boolean(customBodyImg)

              drawLayer('hair_back', lag * 2.2, by, hRot * 0.35, hx, hy)
              if (hideSet.has('headband') && crownPatchImg) {
                drawHeadAlignedOverlay(crownPatchImg, by, hRot, hx, hy)
              }
              drawWhaleTail(by * 0.6, tailRot, tailTipFlex)
              if (!usingCustomBody) {
                if (!hideSet.has('back_bow')) drawLayer('back_bow', 0, by * 0.65)
                if (!hideSet.has('leg_L')) drawLayer('leg_L', 0, 0)
                if (!hideSet.has('leg_R')) drawLayer('leg_R', 0, 0)
              }
              drawLayer('face_base', 0, by, hRot, hx, hy)
              if (usingCustomBody) {
                ctx.save()
                ctx.translate(0, by * 0.65)
                ctx.drawImage(customBodyImg, 0, 0, canvas.width, canvas.height)
                ctx.restore()
              } else {
                drawLayer('body_dress', 0, by * 0.65)
                if (apronRef.current && !hideSet.has('apron_front')) drawLayer('apron_front', lag * 0.8, by * 0.65)
                drawLayer('arm_L', 0, by * 0.65, armLRot, 344, 342)
                drawLayer('arm_R', 0, by * 0.65, armRRot, 506, 315)
              }
              drawLayer('blush_L', 0, by, hRot, hx, hy, 0.85)
              drawLayer('blush_R', 0, by, hRot, hx, hy, 0.85)

              drawClippedEye('L', hx, hy + by, hRot, ex, ey, blinkOpen)
              drawClippedEye('R', hx, hy + by, hRot, ex, ey, blinkOpen)
              drawLayer('mouth_open_smile', 0, by, hRot, hx, hy)

              const hfDx = activeExpr ? 0 : lag * 0.9
              const hfRot = activeExpr ? hRot : hRot * 1.03
              drawLayer('hair_front', hfDx, by, hfRot, hx, hy)
              drawLayer('eyebrow_L', 0, by - (1 - blinkOpen) * 1.4, hRot, hx, hy)
              drawLayer('eyebrow_R', 0, by - (1 - blinkOpen) * 1.4, hRot, hx, hy)

              if (activeExpr) drawExprOverlay(activeExpr, hx, hy, by, hRot)

              ctx.save()
              ctx.translate(hx, hy + by)
              ctx.rotate(hRot * Math.PI / 180)
              ctx.translate(-hx, -hy)
              drawLayer('ear_fin_L', 0, 0, lag * 1.8, 374, 185)
              drawLayer('ear_fin_R', 0, 0, -lag * 1.8, 492, 180)
              if (!hideSet.has('headband')) drawLayer('headband', 0, 0)
              if (!hideSet.has('headband_bow_R')) drawLayer('headband_bow_R', 0, 0)
              if (showHeadwearRef.current && customHeadwearImg) {
                ctx.drawImage(customHeadwearImg, 0, 0, canvas.width, canvas.height)
              }
              drawLayer('ahoge', 0, 0, sway * 4.5 - hRot * 0.4, 425, 88)
              ctx.restore()

              ctx.restore()
            } catch (error) {
              if (!cancelled) {
                cancelled = true
                setReady(false)
                console.warn('[xiaozao-common] Live2D frame failed; using static portrait:', error)
              }
              return
            }
            raf = requestAnimationFrame(frame)
          }
          raf = requestAnimationFrame(frame)
        }

        fetch(asset('live2d-runtime/meta.json'), { credentials: 'same-origin', cache: 'no-store' })
          .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.json()
          })
          .then(meta => {
            if (cancelled) return null
            const layerJobs = Object.keys(meta.layers || {}).map(name => new Promise((resolve, reject) => {
              const image = new Image()
              image.onload = () => { imgs[name] = image; resolve() }
              image.onerror = () => reject(new Error(`Live2D layer missing: ${name}`))
              image.src = asset(`live2d-runtime/${name}.png`)
            }))
            const exprJobs = Object.keys(meta.expressions || {}).map(name => new Promise((resolve, reject) => {
              const image = new Image()
              image.onload = () => { exprImgs[name] = image; resolve() }
              image.onerror = () => reject(new Error(`Live2D expression missing: ${name}`))
              image.src = asset(`live2d-runtime/${name}.png`)
            }))
            const patchJob = loadRelImage('outfits/common/hair_crown_no_hb_patch.png').then(img => { crownPatchImg = img })
            return Promise.all([...layerJobs, ...exprJobs, patchJob]).then(() => {
              if (cancelled) return
              canvas.width = meta.width
              canvas.height = meta.height
              setReady(true)
              start(meta)
            })
          })
          .catch(error => {
            if (!cancelled) {
              console.warn('[xiaozao-common] Live2D assets unavailable; keeping static portrait:', error?.message || error)
            }
          })

        return () => {
          cancelled = true
          syncOutfitRef.current = null
          cancelAnimationFrame(raf)
          window.removeEventListener('pointermove', pointerMove)
          window.removeEventListener('blur', pointerReset)
          document.documentElement.removeEventListener('pointerleave', pointerReset)
          if (media) {
            if (typeof media.removeEventListener === 'function') media.removeEventListener('change', syncMotion)
            else if (typeof media.removeListener === 'function') media.removeListener(syncMotion)
          }
        }
      }, [])

      return h(React.Fragment, null,
        !ready ? h('img', { className: 'fyk-character', src: fallbackSrc, alt, draggable: false }) : null,
        h('canvas', {
          ref: canvasRef, className: `fyk-character fyk-live2d-canvas${ready ? ' is-ready' : ''}`,
          width: 864, height: 1152, 'aria-hidden': true,
        }))
    }

    function KitchenApp({ data, setData, reload }) {
      const [tab, setTab] = useState('bag')
      const [busy, setBusy] = useState(false)
      const busyRef = useRef(false)
      const [toast, setToast] = useState(null)
      const [exprReaction, setExprReaction] = useState(null)
      const [quipIndex, setQuipIndex] = useState(0)
      const [tapCursor, setTapCursor] = useState(0)
      const [serveTarget, setServeTarget] = useState(null)
      const [note, setNote] = useState('')
      const [lightSetting, setLightSetting] = useState(initialLight)
      const [selectedRecipeId, setSelectedRecipeId] = useState(() => data.catalog.recipes[0]?.id || 'white_rice')
      const [cook, setCook] = useState({ phase: 'idle', pos: 0, result: null })
      const heatRef = useRef(0)
      const noteInputRef = useRef(null)
      const modalRef = useRef(null)
      const lastFocusRef = useRef(null)
      const serveWasOpenRef = useRef(false)
      const reloadRef = useRef(reload)
      reloadRef.current = reload
      const { catalog, wallet } = data
      const outfits = catalog.outfits || []
      const currentOutfit = outfits.find(item => item.id === data.appearance?.outfit) || outfits[0] || null
      const showHeadwear = data.appearance?.showHeadwear !== false
      const selectedRecipe = catalog.recipes.find(item => item.id === selectedRecipeId) || catalog.recipes[0]
      const light = resolveLight(lightSetting, data.lighting)

      useEffect(() => {
        if (!toast) return undefined
        const id = setTimeout(() => setToast(null), 4200)
        return () => clearTimeout(id)
      }, [toast])

      useEffect(() => {
        if (!exprReaction) return undefined
        const id = setTimeout(() => setExprReaction(null), 6500)
        return () => clearTimeout(id)
      }, [exprReaction])

      useEffect(() => { setQuipIndex(0) }, [tab, light])

      // The server owns the UTC+8 lighting schedule. Wake up at the exact next boundary
      // instead of waiting for the next 20s poll, then fetch fresh lighting state.
      useEffect(() => {
        if (lightSetting !== 'auto' || !data.lighting) return undefined
        const nextAt = Number(data.lighting.nextChangeAt)
        if (!Number.isFinite(nextAt)) return undefined
        const wait = Math.min(2147483647, Math.max(1000, nextAt - Date.now() + 250))
        const id = setTimeout(() => { reloadRef.current() }, wait)
        return () => clearTimeout(id)
      }, [lightSetting, data.lighting?.nextChangeAt])

      useEffect(() => {
        if (!serveTarget) return undefined
        const onKey = event => {
          if (event.key === 'Escape' && !busyRef.current) closeServe()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [serveTarget])

      useEffect(() => {
        if (serveTarget) {
          serveWasOpenRef.current = true
          const id = setTimeout(() => { if (noteInputRef.current) noteInputRef.current.focus() }, 40)
          return () => clearTimeout(id)
        }
        if (serveWasOpenRef.current) {
          serveWasOpenRef.current = false
          const previous = lastFocusRef.current
          if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus()
        }
        return undefined
      }, [serveTarget])

      useEffect(() => {
        if (cook.phase !== 'heating') return undefined
        let raf = 0
        const start = performance.now()
        const period = 3600
        const tick = timestamp => {
          const phase = ((timestamp - start) % period) / period
          const triangle = phase < 0.5 ? phase * 2 : (1 - phase) * 2
          const pos = triangle * 100
          heatRef.current = pos
          setCook(current => current.phase === 'heating' ? { ...current, pos } : current)
          raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
      }, [cook.phase])

      function showToast(kind, message) {
        setToast({ id: `${Date.now()}-${Math.random()}`, kind, message })
      }

      function openServe(target) {
        lastFocusRef.current = document.activeElement
        setServeTarget(target)
      }

      function closeServe() {
        if (busyRef.current) return
        setServeTarget(null)
      }

      function trapModalTab(event) {
        if (event.key !== 'Tab' || !modalRef.current) return
        const items = Array.from(modalRef.current.querySelectorAll('button:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
          .filter(element => element.offsetParent !== null)
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }

      function setBusyBoth(value) {
        busyRef.current = value
        setBusy(value)
      }

      async function runAction(action, payload) {
        if (busyRef.current) return null
        setBusyBoth(true)
        try {
          const result = await postAction({ action, ...payload, requestId: makeRequestId() })
          setData(result)
          return result
        } catch (error) {
          showToast('error', error?.message || T('actionFailed'))
          return null
        } finally {
          setBusyBoth(false)
        }
      }

      function triggerExpr(exprId, text = null) {
        setExprReaction({ id: `${Date.now()}-${Math.random()}`, exprId, text })
      }

      function tapCharacter(poolLen) {
        const nextExpr = TAP_EXPR_CYCLE[tapCursor % TAP_EXPR_CYCLE.length]
        setTapCursor(index => (index + 1) % TAP_EXPR_CYCLE.length)
        setExprReaction({ id: `${Date.now()}-${Math.random()}`, exprId: nextExpr, text: null })
        if (poolLen > 1) setQuipIndex(index => (index + 1) % poolLen)
      }

      async function buy(item) {
        const result = await runAction('buy', { itemId: item.id })
        if (result?.purchase) {
          triggerExpr('E06_sparkle_excited')
          showToast('success', T('shop.bought', { name: result.purchase.name, qty: result.purchase.qty }))
        }
      }

      async function buyOutfit(item) {
        const result = await runAction('buyOutfit', { outfitId: item.id })
        if (result?.outfitPurchase) {
          triggerExpr('E06_sparkle_excited')
          showToast('success', T('shop.outfitBought', { name: result.outfitPurchase.name }))
        }
      }

      async function equipOutfit(item) {
        const result = await runAction('equipOutfit', { outfitId: item.id })
        if (result?.outfitEquip) {
          triggerExpr(result.outfitEquip.recommendedExpr || 'E01_happy_blink', result.outfitEquip.wearLine || null)
          if (result.outfitEquip.changed) showToast('success', T('bag.outfitEquippedToast', { name: item.name }))
        }
      }

      async function toggleHeadwear() {
        const nextShow = !showHeadwear
        const result = await runAction('setHeadwear', { show: nextShow })
        if (result?.headwearToggle) {
          triggerExpr('E01_happy_blink')
          showToast('success', T(nextShow ? 'bag.headwearShownToast' : 'bag.headwearHidToast'))
        }
      }

      async function saveSettings(nextConfig) {
        if (busyRef.current) return null
        setBusyBoth(true)
        try {
          const result = await postJson('/api/config', nextConfig)
          setData(result)
          showToast('success', T('settings.saved'))
          return result
        } catch (error) {
          showToast('error', error?.message || T('settings.saveFailed'))
          return null
        } finally {
          setBusyBoth(false)
        }
      }

      function switchTab(next) {
        if (busyRef.current || next === tab) return
        if (cook.phase === 'heating' || cook.phase === 'judging') setCook({ phase: 'idle', pos: 0, result: null })
        setServeTarget(null)
        setTab(next)
        // The quota tab is a read-only snapshot; pull a fresh one whenever it is opened.
        if (next === 'quota') reloadRef.current()
      }

      function cycleLight() {
        const next = LIGHT_IDS[(LIGHT_IDS.indexOf(lightSetting) + 1) % LIGHT_IDS.length]
        setLightSetting(next)
        try { localStorage.setItem(LIGHT_KEY, next) } catch { /* ignore */ }
      }

      function chooseRecipe(id) {
        if (busyRef.current || cook.phase === 'heating' || cook.phase === 'judging') return
        setSelectedRecipeId(id)
        setCook({ phase: 'idle', pos: 0, result: null })
      }

      function startCooking() {
        if (busyRef.current) return
        if (missingFor(selectedRecipe, data.inventory).length > 0) {
          showToast('error', T('kitchen.noIngredients'))
          return
        }
        heatRef.current = 0
        setCook({ phase: 'heating', pos: 0, result: null })
      }

      async function stopCooking() {
        if (busyRef.current || cook.phase !== 'heating') return
        const position = Math.max(0, Math.min(100, heatRef.current))
        setCook(current => ({ ...current, phase: 'judging', pos: position }))
        setBusyBoth(true)
        try {
          const result = await postAction({ action: 'cook', recipeId: selectedRecipeId, position, requestId: makeRequestId() })
          setData(result)
          setCook({ phase: 'result', pos: position, result: result.cook })
          triggerExpr(exprForQuality(result.cook?.quality), selectedRecipe?.verdicts?.[result.cook?.quality] || null)
          if (result.cook?.quality === 'perfect') showToast('success', T('kitchen.perfectToast'))
        } catch (error) {
          showToast('error', error?.message || T('actionFailed'))
          setCook({ phase: 'idle', pos: 0, result: null })
        } finally {
          setBusyBoth(false)
        }
      }

      async function confirmServe() {
        if (!serveTarget || busyRef.current) return
        setBusyBoth(true)
        try {
          const result = await postAction({
            action: 'serve', dishId: serveTarget.dishId, quality: serveTarget.quality,
            note: note.trim(), requestId: makeRequestId(),
          })
          setData(result)
          setServeTarget(null)
          setNote('')
          triggerExpr(serveTarget.quality === 'perfect' ? 'E06_sparkle_excited' : 'E01_happy_blink', result.serve?.reaction || null)
          showToast('success', T('bag.servedToast'))
        } catch (error) {
          showToast('error', error?.message || T('actionFailed'))
        } finally {
          setBusyBoth(false)
        }
      }

      const lightName = T(`light.${light}`)
      const lightLabel = lightSetting === 'auto'
        ? T('lightLabel', { name: T('light.autoActive', { name: lightName }) })
        : T('lightLabel', { name: lightName })
      const lightTitle = lightSetting === 'auto' && data.lighting?.nextChangeAt
        ? T('light.autoTitle', {
          current: lightName,
          next: T(`light.${data.lighting.next}`),
          time: formatLightClock(data.lighting.nextChangeAt),
        })
        : lightSetting === 'auto' ? T('light.title') : T('light.manualTitle', { name: lightName })

      const targetRecipe = serveTarget ? catalog.recipes.find(item => item.id === serveTarget.dishId) : null
      const targetQuality = serveTarget ? qualityFor(catalog, serveTarget.quality) : null
      const modalOpen = Boolean(serveTarget && targetRecipe && targetQuality)
      const tokenTitle = T('wallet.tokenTitle', { tokens: Math.round(wallet.todayEffectiveTokens).toLocaleString('en-US'), next: Math.round(wallet.tokensToNextTicket).toLocaleString('en-US') })
      const tokenRule = T('wallet.rule', {
        tokens: Math.round(wallet.todayEffectiveTokens).toLocaleString('en-US'),
        rate: Number(wallet.tokensPerTicket).toLocaleString('en-US'),
        next: Math.round(wallet.tokensToNextTicket).toLocaleString('en-US'),
      })

      const header = h('header', { className: 'fyk-head' },
        h('div', { className: 'fyk-brand' },
          h('img', { src: asset('fx/emblem.png'), alt: '' }),
          h('div', null, h('h1', null, T('title')), h('p', null, T('subtitle')))),
        h('div', { className: 'fyk-head-tools' },
          h('div', { className: 'fyk-wallet' },
            h('div', { className: 'fyk-stat', title: T('wallet.ticketTitle') },
              h('img', { src: asset('ui/ticket.png'), alt: '' }),
              h('div', null, h('small', null, T('wallet.ticket')), h('strong', null, String(wallet.balance)))),
            h('div', { className: 'fyk-stat', title: tokenTitle },
              h('img', { src: asset('ui/token.png'), alt: '' }),
              h('div', null, h('small', null, T('wallet.today')), h('strong', null, compactTokens(wallet.todayEffectiveTokens)))))))

      const tabs = h('nav', { className: 'fyk-tabs', 'aria-label': T('title') },
        ['bag', 'shop', 'kitchen', 'quota', 'settings'].map(id => h('button', {
          key: id, type: 'button', 'aria-pressed': tab === id ? 'true' : 'false', disabled: busy,
          onClick: () => switchTab(id),
        }, id === 'settings' || id === 'quota'
          ? h('span', { className: 'fyk-tab-glyph', 'aria-hidden': true }, id === 'settings' ? '⚙' : '◔')
          : h('img', { src: asset(`ui/tab-${id}.png`), alt: '', 'aria-hidden': true }),
        h('span', null, T(`tab.${id}`)))))

      let content = null
      if (tab === 'bag') {
        content = h(BagPanel, {
          data, onServe: openServe, onEquipOutfit: equipOutfit, onToggleHeadwear: toggleHeadwear,
          goKitchen: () => switchTab('kitchen'), goShop: () => switchTab('shop'), busy,
        })
      } else if (tab === 'shop') {
        content = h(ShopPanel, { data, onBuy: buy, onBuyOutfit: buyOutfit, onEquipOutfit: equipOutfit, busy })
      } else if (tab === 'settings') {
        content = h(SettingsPanel, { data, busy, onSave: saveSettings, onNotify: showToast })
      } else if (tab === 'quota') {
        content = h(QuotaPanel, { data })
      } else {
        content = h(KitchenPanel, {
          data, selectedRecipeId, onSelectRecipe: chooseRecipe, cook, onStart: startCooking, onStop: stopCooking,
          onGoBag: () => switchTab('bag'), onGoShop: () => switchTab('shop'), busy, light,
        })
      }

      let stageExpr = light === 'night' ? 'E05_sleepy' : 'E00_default'
      if (tab === 'kitchen') {
        if (cook.phase === 'heating' || cook.phase === 'judging') stageExpr = 'E06_sparkle_excited'
        else if (cook.phase === 'result' && cook.result?.quality) stageExpr = exprForQuality(cook.result.quality)
        else if (missingFor(selectedRecipe, data.inventory).length > 0) stageExpr = 'E04_pout_hungry'
      }
      if (exprReaction?.exprId && UNIVERSAL_EXPRESSIONS[exprReaction.exprId]) {
        stageExpr = exprReaction.exprId
      }
      const quipTab = tab === 'settings' || tab === 'quota' ? 'bag' : tab
      const quipPool = catalog.quips?.[light]?.[quipTab]?.length
        ? catalog.quips[light][quipTab]
        : [T(`quip.${quipTab}`)]
      const bubbleText = exprReaction?.text || quipPool[quipIndex % quipPool.length]
      const bubbleKey = exprReaction?.text ? `reaction:${exprReaction.id}` : `quip:${light}:${quipTab}:${quipIndex}`
      const fallbackSrc = asset(UNIVERSAL_EXPRESSIONS[stageExpr]?.fallback || 'char/E00_default.png')

      const stage = h('section', { className: 'fyk-stage', 'aria-label': T('stageAria'), 'aria-hidden': modalOpen ? 'true' : undefined, inert: modalOpen ? '' : undefined },
        h('div', { className: 'fyk-stage-top' },
          h('span', { className: 'fyk-duty' }, h('span', { className: 'fyk-duty-dot' }), T('duty')),
          h('button', { type: 'button', className: 'fyk-light-btn', onClick: cycleLight, title: lightTitle },
            h('span', { 'aria-hidden': true }, '☼'), lightLabel)),
        h('button', {
          type: 'button', className: 'fyk-character-hit', onClick: () => tapCharacter(quipPool.length),
          'aria-label': T('tapAria'), title: T('tapAria'),
        }, h(UniversalLive2D, {
          exprId: stageExpr,
          showApron: tab === 'kitchen' && (!currentOutfit || currentOutfit.id === 'default'),
          outfit: currentOutfit,
          showHeadwear,
          fallbackSrc,
          alt: T('charAlt'),
        })),
        h('div', { className: 'fyk-bubble', role: 'status' },
          h('span', { className: 'fyk-bubble-tag' }, T('bubbleTag')),
          h('span', { className: 'fyk-bubble-text', key: bubbleKey }, bubbleText)))

      const panel = h('aside', { className: 'fyk-panel', 'aria-hidden': modalOpen ? 'true' : undefined, inert: modalOpen ? '' : undefined },
        header,
        h('div', { className: 'fyk-rule' }, tokenRule),
        tabs,
        h('div', { className: 'fyk-content', role: 'region', 'aria-label': T(`tab.${tab}`) }, content))

      const modal = modalOpen
        ? h('div', { className: 'fyk-modal-mask', onClick: event => { if (event.target === event.currentTarget) closeServe() } },
          h('div', { className: 'fyk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fyk-serve-title', ref: modalRef, onKeyDown: trapModalTab },
            h('div', { className: 'fyk-modal-top' },
              h('img', { src: asset(targetQuality.id === 'crust' ? 'food/dish-scorched.png' : targetRecipe.icon), alt: T('bag.photoAlt') }),
              h('div', null,
                h('h3', { id: 'fyk-serve-title' }, T('bag.serveTitle')),
                h('small', null, `${targetRecipe.name} · ${T('bag.quality', { name: targetQuality.name })}`),
                h('p', null, targetQuality.desc))),
            h('label', { className: 'fyk-field-label', htmlFor: 'fyk-serve-note' }, T('bag.noteLabel')),
            h('textarea', {
              id: 'fyk-serve-note', className: 'fyk-note-input', value: note, maxLength: 80, ref: noteInputRef,
              placeholder: T('bag.notePlaceholder'), onChange: event => setNote(event.target.value),
              disabled: busy,
            }),
            h('div', { className: 'fyk-modal-actions' },
              h('button', { type: 'button', className: 'fyk-btn ghost', disabled: busy, onClick: closeServe }, T('bag.cancel')),
              h('button', { type: 'button', className: 'fyk-btn', disabled: busy, onClick: confirmServe }, T('bag.serveConfirm')))))
        : null

      return h('div', { className: 'fyk-page' },
        h('style', null, CSS),
        h('div', { className: 'fyk-shell', style: { backgroundImage: `url("${asset(`bg/room-${light}.png`)}")` } },
          stage, panel,
          toast ? h('div', { className: `fyk-toast ${toast.kind === 'error' ? 'error' : ''}`, role: toast.kind === 'error' ? 'alert' : 'status' }, toast.message) : null,
          modal))
    }

    function XiaozaoCommonPage() {
      const { data, setData, error, reload } = useKitchenData()
      if (!data) return h(KitchenLoading, { error, reload })
      return h(KitchenApp, { data, setData, reload })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        tt = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'xiaozao-common: locale dictionaries')
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'xiaozao-common-page', order: 58, label: () => tt('sidebar'),
        }, panelIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'xiaozao-common-page',
        }, XiaozaoCommonPage))
      },
    }
  },
})
