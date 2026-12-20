# 小灶·通用版

DSH 独立插件，包名 `@local/xiaozao-common`，版本 `0.4.1`。GitHub 仓库：<https://github.com/mlirya/dsh-xiaozao-common>。

![小灶·通用版 0.4.0 实机：普版大肥鱼 Live2D 舞台与 C01–C10 衣橱](docs/preview-v0.4.0.png)

这是一个**包含普板大肥鱼 Live2D 角色舞台、`C01–C10` 通用换装与纯本地台词文案**的小灶。它保留“有效 token 换成鲸元券，买食材/服饰、看火候做饭、端上桌记一顿、衣橱换装”的核心循环，在 0.3.0 接入 `universal-l2d-v1.0` 角色舞台与 `flavor.js` 本地文案，并在 0.4.0 接入 `universal-outfits-C01-C10-v1.0` 通用换装（含 10 套 `864×1152` 服饰、8 套可单独收起/佩戴的专属头饰、`hair_crown_no_hb_patch` 发冠修补层与 `512×512` 商店图标）；依然**不写入 `AGENTS.md`**、**不挂载模型流钩子**。0.4.1 补上投喂后的首轮对话反馈——待回应记录只保存在小灶自己的 state，下一条真实用户消息通过 DSH 原生 `agent/pre-step` 作为一次性上下文送入模型。

本版从已冻结的 `dsh-feiyu-kitchen-v0.6.0.zip` 公开基线另起，和自用版《大肥鱼的小灶》**包名、插件行、侧栏入口、HTTP 路由、配置行、存档目录、localStorage 键**都不同，两份插件可以同时启用、各记各的账。

## 安装

发布包 `dsh-xiaozao-common-v0.4.1.zip` 可在 [Releases](<https://github.com/mlirya/dsh-xiaozao-common/releases/tag/v0.4.1>) 下载。解压后得到 `dsh-xiaozao-common/` 目录，在 DSH 的插件管理中从该本地目录安装并启用包 `@local/xiaozao-common`；启用后点击左侧栏的 **小灶·通用**。发布包是源码包，不含 `node_modules`。

从源码运行时，先在该目录安装唯一运行依赖 `@deepseek-ai/schemastery@3.20.1`，再让 DSH 从本地目录安装并启用：

```powershell
pnpm install --prod --ignore-scripts
```

已在 DSH Desktop `0.3.0-rc.4`（Windows）上实机验证。

## 角色形象来源与授权声明

> 0.3.0（2026-12-20）已接入基于 ZipZipPipe 形象改编的通用版 Live2D 角色立绘（`universal-l2d-v1.0`）。

通用版小灶的角色形象沿用 **ZipZipPipe** 在哔哩哔哩发布的二创形象（《加班到现在，发点近期做的三视图》，<https://b23.tv/JXX386M>），自 0.3.0 起已在其基础上完成 Live2D 拆层、表情差分与 `C01–C10` 通用换装等二次创作。

- **许可**：角色形象及其改编部分依 **CC BY-NC-SA 4.0（署名—非商业性使用—相同方式共享 4.0）** 使用与发布。见[许可说明](<https://creativecommons.org/licenses/by-nc-sa/4.0/>)与[许可全文](<https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.zh-hans>)。
- **署名**：保留 ZipZipPipe 的署名、来源作品与链接、许可链接，并注明修改。推荐署名见 [NOTICE.md](NOTICE.md)。
- **非商业**：不得将角色形象或其改编用于商业目的。
- **相同方式共享**：对角色形象的改编须以 CC BY-NC-SA 4.0 或兼容许可发布。
- **不得附加限制**：不得以附加条款或技术措施限制他人行使该许可允许的权利。
- **非官方**：本插件与 ZipZipPipe、哔哩哔哩无隶属或合作关系，不代表原作者认可或背书。
- **范围**：声明适用于 ZipZipPipe 的角色形象及其改编部分；未基于该形象的插件代码与素材不在此列，权利仍归各自权利人。

完整声明见 [NOTICE.md](NOTICE.md)。

## 舞台与表现（0.3.0–0.4.0）

- 左侧接入通用版 `universal-l2d-v1.0` 原生 Canvas 2.5D 舞台（34 层裁边图层 + 6 张 `E01–E06` 表情叠加层 + 7 张 `expressions_full` 静态兜底图）：支持呼吸、自动眨眼、视线跟随、双臂/耳鳍/呆毛/鲸尾柔性摆动，以及 `prefers-reduced-motion: reduce` 降级。
- **场景与换装联动**：默认海军蓝白女仆装在「小窝厨房」自动穿戴独立围裙 `apron_front`；换穿 `C01–C10` 服饰时自动按图层规则替换衣装（保持 `face_base` 位于领口下、启用发冠修补层 `hair_crown_no_hb_patch`、呆毛 `ahoge` 位于头饰上方，并仅对 `C01` 隐藏右侧蝴蝶结 `headband_bow_R`）；专属头饰可在背包衣橱单独收起或戴上。
- **普板大肥鱼文案（`flavor.js`）**：按“本大肥鱼 / 本鲸 / 主人 / 蓝白女仆装 / 爱吃米饭 / 懒萌傲娇 + 颜文字与 Emoji”编写 121 条食物/日常文案与 11 套服饰穿戴/店员文案；只用于界面气泡与卡片展示。

## 本版仍保持精简的部分

- 独立散件发饰槽（A/B/C）与发饰商店；通用版仅提供整套 `C01–C10` 服饰与其配套专属头饰开关。
- `AGENTS.md` 的投喂/装束区块与一次性便签。通用版**不读也不写**任何会话人设文件，也不监听 `llm/stream`；用量仍只来自 DSH 原生事件，投喂反馈改用 DSH 原生 `agent/pre-step` 一次性上下文。

## 打开方式

在 DSH 左侧点击 **小灶·通用**。界面左侧是通用版 Live2D 角色舞台（右上角为光线开关），右侧是五个页签：**背包 / 商店 / 小窝厨房 / 额度 / 设置**，顶栏右侧为鲸元券余额与今日有效 token。

## 功能

### 鲸元券

- 只在插件启用时记录 DSH 原生会话的 `assistant/message` / `assistant/attempt` 用量。
- **有效 token = 未命中缓存的 `inputTokens` + `outputTokens`**；缓存读写不计。
- 按 UTC+8 自然日结算，默认每 **1,000 有效 token = 1 张鲸元券**，当天向下取整，零头不结转；首次生成状态赠送 1,000 张券。换算率在设置页可改，只影响之后的入账。
- 每个用量样本去重；当日计数只认最高水位，不补发也不会倒退。用量账本只留最近 3 天。

### 额度观测（0.2.0）

- 「额度」是只读页签：显示当前鲸元券余额、累计获得/消费、今日 API 请求、今日有效 token、今日已折券、距下一张券的 token 数与进度条；下方是累计 API 请求/有效 token、今日 Token 明细和近 3 日账本。
- **API 请求次数**按带 usage 的 `(session, turn, step)` 样本去重计数；重复事件不重复算。当前 DSH 一次模型响应 step 计一次，不等同于所有网络层 HTTP 尝试或失败重试。
- **Token 明细**：`inputTokens`（未缓存输入）、`outputTokens`、`cacheReadTokens`、`cacheWriteTokens` 与含缓存 `totalTokens`（缺省按四项合计）；有效 token 仍只算输入 + 输出，缓存不计入折券。
- **版本迁移**：`state.json` 升到版本 2。原有 3 日账本中的数字样本只回填累计请求数与有效 token，不伪造输入/输出/缓存明细；明细从 0.2.0 启用后逐条累计，页面显示今日已覆盖多少次请求。`usage.days` 仍只保留最近 3 个 UTC+8 自然日，`telemetry.totals` 持续累计。
- 切到「额度」页时主动刷新一次，平时随 20 秒轮询更新；不发额外 API 请求、不改余额或物品，也不涉及任何对话提示。

### 补给铺与新衣架

食材默认定价为：白米 30、海苔 20、鸡蛋 25、柴鱼片 30（鲸元券），按份购买并带 `requestId` 幂等。下方「小灶衣橱 · 新衣架」提供 `C01–C10` 共 10 套通用服饰（默认价 220–460 鲸元券，均可在设置页自定义），买下后可直接在商店点击「立即换穿」，也可在背包衣橱随时切换与收起/戴上专属头饰。

### 小窝厨房

四张固定菜谱：

| 菜谱 | 需要 |
| --- | --- |
| 白米饭 | 白米 ×1 |
| 海苔饭团 | 白米 ×1 + 海苔 ×1 |
| 蛋炒饭 | 白米 ×1 + 鸡蛋 ×1 |
| 柴鱼拌饭 | 白米 ×1 + 柴鱼片 ×1 |

开火后指针在 0–100 的火候条上往返，点「起锅！」定格：距中心 52 不超过 6 为 **完美**，不超过 16 为 **刚好**，更低为 **偏软**，更高为 **锅巴**。失手也能吃，只影响品质图章、说明与图标，不扣额外材料、没有惩罚。结果收进背包。

### 背包与用餐簿

成品按菜谱 × 品质存放。点一份成品「端上桌」，可以留一条最多 80 字的备注，确认后扣掉一份成品并记入用餐簿。用餐簿界面显示最近 30 条，状态保留最近 120 条。每次端上桌还会在自己的 `state.feedback.pending` 里留一条待回应记录，等下一次真实对话回应（见下节）。**它只写本地 state，不改 `AGENTS.md`，也不调用外部模型。**

### 投喂反馈（0.4.1）

- 「端上桌」成功（包括带备注）会在 `state.feedback.pending` 追加一条待回应记录；相同 `requestId` 重试不会重复排队。多次投喂会合并进同一轮上下文，队列最多保留最近 24 条。
- DSH Host 的 `agent/pre-step` 监听器只在进入的步骤带真实用户消息（`source.kind === 'user'`）时，把待回应记录转换成一条 DSH 原生 user-role 上下文消息（`source.kind: 'xiaozao-common-feed'`、`form: 'notice'`），插在那条用户消息之前；并入步骤后立即清空 pending。纯工具续步、定时消息、运行时上下文或其他非主人消息不会消费它。
- **不依赖 `AGENTS.md` 存在或可写**：没有 `~/.dsh/AGENTS.md` 的 DSH 也能正常回应投喂。这条上下文会成为该会话历史的一部分（DSH 的持久会话日志），提示模型只在紧随其后的那轮回复开头自然回应一次；它是会话级一次性上下文，不是全局系统提示。
- 若暂时没有下一条真实用户消息，pending 会留在 state 里等；`lastDeliveredAt` 记录最近一次并入步骤的时间。多个并发会话里最先到来的那条真实用户消息会消费掉当前的待回应记录。

### 时间感知光线

- 按 UTC+8 默认在 **05:00 清晨 → 10:00 白昼 → 16:00 黄昏 → 19:00 夜晚** 自动切换背景和厨房横幅；四档开始时刻可在设置页改，必须依次递增。
- 顶栏按钮显示「光线：自动 · 当前光线」，悬停可看下一次切换时间；到点会主动刷新。手动选择会临时覆盖自动，雨天只能手动选。
- 模式存在浏览器 `localStorage['xiaozao-common:light']`；只是装饰，不进存档，不联网、不读定位或天气。

### 设置（0.1.0–0.4.1）

设置页可改：每张券所需有效 token（1–10,000,000）、4 种食材单价（0–1,000,000）、10 套服饰定价（0–1,000,000）、4 张菜谱 × 4 种食材用量（各 0–99）、四档光线整点（0–23 且递增）。保存经 `POST /xiaozao-common/api/config` 校验后写入 DSH profile 的 `xiaozao-common` 配置行；重载与升级保留，保存后立即生效。非法值返回 400 `XIAOZAO_BAD_CONFIG`。

## 数据与边界

| 路径 | 内容 |
| --- | --- |
| `~/.dsh/xiaozao-common/state.json` | 唯一状态（版本 2）：钱包、`usage.days`（最近 3 日逐请求样本，含有效 token 与原始明细）、`telemetry`（累计请求/有效 token 及输入、输出、缓存明细）、库存、成品、`appearance`（当前服饰、已解锁服饰、头饰开关）、`feedback`（待回应投喂队列、最近送达时间）、用餐簿、最近请求 id；不读取自用版存档。 |
| DSH profile `cordis.patch.yml` 的 `xiaozao-common` 行 | 设置页保存的换算率、食材价、服饰定价、菜谱用量、光线时刻。 |
| 浏览器 `localStorage['xiaozao-common:light']` | 仅光线展示偏好。 |

没有 `AGENTS.md` 写入，没有 `llm/stream` 监听，没有身体/成长/自动生活/外部模型调用，没有网络请求。投喂反馈通过 DSH 原生 `agent/pre-step` 一次性上下文完成，不写文件也不访问外部服务；待回应记录留在 `state.feedback`。默认值见 `kitchen-core.js` 的 `DEFAULT_KITCHEN_CONFIG`。

## 文件

```text
dsh-xiaozao-common/
├─ package.json / cordis.patch.yml        DSH bundle 清单
├─ pnpm-lock.yaml                         锁定运行依赖 @deepseek-ai/schemastery 3.20.1（源码安装时还原 node_modules/）
├─ .gitignore                             不提交 node_modules/ 等本地文件
├─ index.js                               Host：Config、路由、session/event 用量监听与 agent/pre-step 投喂反馈
├─ kitchen-core.js                        状态、可调配置、token 入账、商店、火候、用餐簿、时间光线、投喂反馈队列
├─ flavor.js                              普板大肥鱼 121 条纯本地文案册
├─ client.js                              Client：双栏 React 页面（左侧通用版 Live2D 舞台 + 气泡 + 右侧五页签）
├─ assets/                                bg、food、fx、ui 通用素材 + live2d-runtime/（34层+6表情）+ char/（7张兜底立绘）+ outfits/（C01-C10 共29张图层与图标）
├─ icon.png / locale/*.json               插件图标、管理页标题说明
├─ docs/DETAIL.md                         详情页；docs/preview-v0.4.0.png 为 0.4.0 首页实机截图，preview-quota.png / preview.png 为早期版本截图
├─ NOTICE.md                              角色形象来源与 CC BY-NC-SA 4.0 授权声明
├─ CHANGELOG.md                           版本更新日志
└─ selftest.mjs                           隔离临时目录上的规则与来源自检
```

## 验证

```powershell
node .\selftest.mjs
```

自测覆盖：新状态字段、缓存 token 排除与去重、额度 API 请求计数与原始输入/输出/缓存明细、同 key 样本更正不重复计数、v1 数值账本迁移回填、3 日裁剪后保留累计、默认与自定义配置下的购买/做菜/用餐、服饰定价与服饰购买/幂等/换穿/头饰开关、幂等与失败不扣东西、用餐与换装不改 AGENTS、UTC+8 光线边界、`apply()` 路由与事件接线、投喂队列/重复请求不重复排队/一次性消费/非主人步骤不消费/无 `AGENTS.md` 的 `agent/pre-step` 注入，以及通用版 Live2D 34 层/6 表情/7 兜底 + `C01–C10` 29 张换装 PNG 的完整性、121 条本地文案与 11 套服饰文案校验。测试只在临时目录写状态。

0.2.0 实机核对（2026-12-20 12:12 左右）：自用版验收通过后同步接入通用小灶；重载并打开 **小灶·通用**，五页签完整排成一行，新增的「额度」页显示当前余额、今日 API 请求/有效 token/已折券/下一张券进度、累计观测、Token 明细与近 3 日账本；页面顶部和滚动到底部都核对过。通用版原来的游戏数据没有被重写：余额、0 份成品、0 条用餐记录保持，`AGENTS.md` 未动。v1 的 138 条历史用量样本迁移成 v2 的请求数与有效 token；随后新请求逐条补齐输入/输出/缓存明细。热重载瞬间发现旧监听会漏更新累计，已在 core 加入“以保留账本为下界修复缺失增量”的自愈并在隔离自测中覆盖；两端一致后截图见 `docs/preview-quota.png`。

0.4.0 实机核对（2026-12-20 13:08 左右）：通用版 Live2D 角色舞台与 `C01–C10` 衣橱正常显示；背包显示已解锁 2/10 套（C03、C10），当前穿着 C10 沧浪幻海偶像打歌服、头饰佩戴中；累计消费 700 = C03 的 240 + C10 的 460。购买与换穿由主人在实机验证通过；`selftest.mjs` **ALL PASS**。

0.4.1 实机核对（2026-12-20 13:49 左右）：在真实 DSH 中预置一条待回应投喂记录后，新建会话发送「在吗？请只回复：在。」，回复开头自然出现「主人赏的白米饭真香，本鲸吃得很满足呢～」，随后才回答「在。」。会话日志确认新增 `source.kind=xiaozao-common-feed, form=notice` 的 user-role 上下文；`state.feedback.pending` 已清空、`lastDeliveredAt` 写入；后续消息不会重复收到。`selftest.mjs` **ALL PASS**。
