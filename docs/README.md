# 黄金矿工 (Gold Miner) — 双人版

基于 Canvas 的「黄金矿工」同屏双人小游戏，纯前端实现。

## 技术栈

- **框架**: Vue 3 (`<script setup>` SFC)
- **语言**: TypeScript
- **构建**: Vite 8
- **渲染**: HTML5 Canvas 2D
- **包管理**: pnpm

## 开发命令

```bash
pnpm dev       # 启动开发服务器（已设 host 0.0.0.0，局域网可访问 http://本机IP:5173）
pnpm build     # 类型检查 (vue-tsc -b) + 构建
pnpm preview   # 预览构建产物
```

> `vite.config.ts` 已配置 `server.host: '0.0.0.0'`，供局域网内其他设备访问。

## 目录结构

```
gold-miner/
├── index.html                  # 入口 HTML(标题"黄金矿工")
├── vite.config.ts              # Vite 配置(host 0.0.0.0)
├── src/
│   ├── main.ts                 # 应用入口
│   ├── App.vue                 # HUD + 覆盖层(菜单/暂停/过关/胜利/结束)
│   ├── style.css               # 全局样式
│   ├── components/
│   │   └── GameCanvas.vue      # Canvas 载体 + 键盘输入映射
│   ├── composables/
│   │   └── useGame.ts          # 模块级单例，桥接 Game 引擎与 Vue 响应式
│   └── game/
│       ├── engine.ts           # 核心：游戏循环 / 状态机 / 双玩家逻辑
│       ├── renderer.ts         # 纯绘制：背景/矿工/绳索/钩子/各类物品/特效/文字
│       ├── hook.ts             # 钩尖碰撞检测、收回速度计算
│       ├── miner.ts            # 摆动角度、钩尖坐标计算
│       ├── items.ts            # 道具定义表 + createItem + powerOf
│       ├── levels.ts           # 关卡配置(目标分/限时/生成数量)
│       ├── constants.ts        # 物理与游戏常量
│       └── types.ts            # 全部类型定义
├── public/                     # 静态资源
└── docs/                       # 开发文档(本文件)
```

## 核心架构

### 数据流

`Game` 引擎每帧（`requestAnimationFrame`）执行 `update()` + `render()`，随后调用 `onSnapshot` 回调，把 `GameSnapshot` 写入 `useGame.ts` 里的模块级 `shallowRef`；Vue 组件通过计算属性读取 `snapshot` 渲染 HUD 与覆盖层。

`useGame` 是模块级单例，内部持有唯一 `Game` 实例，对外暴露 `startGame/launch/useItem/switchItem/nextLevel/restart/backToMenu/togglePause/resize/destroy` 等方法。

### 游戏状态机 (`GamePhase`)

`idle → playing → levelComplete → gameOver / victory`

- **idle**: 主菜单，等待选择模式
- **playing**: 进行中（内部每个玩家的钩子另有 `HookPhase`）
- **levelComplete**: 合作模式过关（未到最后一关）
- **gameOver**: 合作失败 / 竞技结束
- **victory**: 合作通过全部 30 关

### 每玩家钩子状态 (`HookPhase`)

每个玩家独立：`swinging → launching → retracting → (回到 swinging)`

- **swinging**: 钩子摆动，等待发射
- **launching**: 钩子向外伸出
- **retracting**: 钩子收回（速度受抓取物重量影响）

### 双玩家模型

- `players: [PlayerState, PlayerState]`，索引 0=P1、1=P2。
- 布局：`pivotX = w * 0.33 / 0.67`，`pivotY = h * 0.16`（共用）。
- 两位玩家共享同一片 `items`（矿石场）、`decor`（背景装饰）、`effects`/`texts`（特效与结算文字）。
- 各自独立：钩子状态、分数（`score` 累计 / `roundScore` 本关）、道具背包 `inventory`、选中道具 `selected`、加速标志 `boostActive`。

### 关键类/方法（engine.ts）

| 成员 | 说明 |
| --- | --- |
| `startGame(mode)` | 重置并开始竞技或合作模式 |
| `launch(i)` / `useItem(i)` / `switchItem(i)` | 玩家输入（i = 0/1） |
| `updatePlayer(p, dt)` | 单玩家钩子摆动/发射/收回逻辑 |
| `deliver(p)` | 抓取物收回结算（计分 / 道具入库 / 文字提示） |
| `explode(tnt, chain)` | TNT 即时爆炸，范围清空 + 连锁 + 波及对手拖拽物 |
| `generateItems(spawns)` | 摊平类型 → 洗牌 → 逐个放置（保证均匀分布） |
| `emit()` | 生成 `GameSnapshot` 回调给 Vue |

## 游戏模式与规则

### 竞技模式
- 时长 **120 秒**（`COMPETITIVE_TIME`）。
- 双方自由抓取，时间到按 `score` 判定：`winner` 0=P1 胜 / 1=P2 胜 / 2=平局。

### 合作闯关
- 共 **30 关**（`TOTAL_LEVELS`），每关 **40 秒**。
- 过关条件：双方 `roundScore` 合计 ≥ 关卡目标（`levelTarget = round(300 × 1.22^(level-1) × 1.6)`）。
- 超时未达标 → 失败；通过第 30 关 → 通关胜利。

## 操作键位

| 动作 | 玩家1 | 玩家2 |
| --- | --- | --- |
| 出钩子 | `S` | `↓` |
| 使用道具 | `W` | `↑` |
| 切换道具 | `A` | `←` |
| 暂停 | `Space` | `Space` |

> 键位映射在 `src/components/GameCanvas.vue` 的 `onKeydown`。

## 物品（矿石）定义表

来源：`src/game/items.ts` 的 `ITEM_DEFS`。`bag` 分值在创建时随机（`BAG_MIN_VALUE`~`BAG_MAX_VALUE`）。

| 类型 (ItemType) | radius | weight | value | 说明 |
| --- | --- | --- | --- | --- |
| gold-small | 12 | 1 | 25 | 小金块 |
| gold-medium | 22 | 2 | 60 | 中金块 |
| gold-large | 34 | 3 | 150 | 大金块 |
| gold-giant | 44 | 9 | 500 | 巨型金块（最重、最慢） |
| diamond | 10 | 2 | 600 | 钻石 |
| stone-small | 14 | 4 | 15 | 小石头（圆形） |
| stone-large | 30 | 8 | 40 | 大石头（不规则岩块） |
| bag | 18 | 2 | 80~250 | 布袋（随机钱袋） |
| tnt | 14 | 1 | 0 | 红色炸药（勾到即爆炸） |
| power-bomb | 14 | 1 | 0 | 道具·炸药（拾取入库） |
| power-boost | 14 | 1 | 0 | 道具·加速（拾取入库） |

> 收回速度公式：`retractSpeed = BASE_RETRACT_SPEED / (1 + (weight-1) × WEIGHT_FACTOR)`，再乘加速倍率。`WEIGHT_FACTOR=0.6`、`BASE_RETRACT_SPEED=420`。

## 能力道具系统

道具从场地拾取（`power-bomb`/`power-boost` 被抓回收回时 `inventory + 1`）。`A`/`←` 在「炸药 ↔ 加速」间切换，`W`/`↑` 使用当前选中（数量为 0 则无效）。

- **炸药 (bomb)**：仅当钩子处于 `retracting` 且有 `grabbed` 时可用——炸掉当前抓取物、钩子立即复位（`useItem`）。
- **加速 (boost)**：**一次性整段加速**——使用后置 `boostActive=true`，本次收回全程速度 ×2（`BOOST_MULTIPLIER=2`），收回完成（`deliver`）后自动清除。

## 特殊机制

- **TNT 即时爆炸**：钩尖碰到 `tnt` 时立即触发 `explode()`，不再拖回、不扣分。爆炸半径 = `min(w,h) × EXPLOSION_RADIUS_FRACTION(0.18)`，清除范围内所有物品，**连锁引爆范围内其他 TNT**（`chain: Set` 去重、同帧级联），并波及对手正在拖回中的 `grabbed`（置 null）。
- **拖拽动画**：抓取物从 `items` 移除后存入 `p.grabbed`，收回时其 `x/y` 每帧跟随钩尖；`renderer` 在绳索后、钩子前绘制 `grabbed`，在出钩点结算消失。
- **结算文字**：`deliver` 在玩家支点上方生成 `FloatingText`（`+分数` / `-` / `炸药 +1` / `加速 +1`），淡出并上浮。
- **随机形状**：每个 `Item` 带 `seed`，`renderer` 用确定性 `hash(seed, i)` 生成稳定随机形状（金块 7~9 段不规则、大石头 7~10 段岩块+裂纹），同物每帧不闪烁。

## 关键常量（constants.ts 当前值）

| 常量 | 值 | 说明 |
| --- | --- | --- |
| `PIVOT_FRACTION` | 0.16 | 支点纵向位置 |
| `MAX_ROPE_VERTICAL` / `MAX_ROPE_HORIZONTAL` | 0.85 / 0.7 | 绳长上限（maxRope = max(h×V, w×H)） |
| `SWING_AMPLITUDE` | (69×π)/180 ≈ 1.204 | 摆动半幅 69°，总范围 138° |
| `SWING_SPEED` | 1.6 | 摆动角速度 |
| `LAUNCH_SPEED` | 520 | 发射速度 |
| `BASE_RETRACT_SPEED` | 420 | 基础收回速度 |
| `WEIGHT_FACTOR` | 0.6 | 重量对收回速度的影响系数 |
| `HOOK_RADIUS` | 9 | 钩尖碰撞半径 |
| `BAG_MIN/MAX_VALUE` | 80 / 250 | 布袋随机分值区间 |
| `PLAYER_X_FRACTIONS` | [0.33, 0.67] | 双玩家横向位置 |
| `BOOST_MULTIPLIER` | 2 | 加速倍率 |
| `EXPLOSION_RADIUS_FRACTION` | 0.18 | TNT 爆炸半径（×min(w,h)） |
| `COMPETITIVE_TIME` | 120 | 竞技时长（秒） |
| `TOTAL_LEVELS` | 30 | 合作总关卡数 |

## 渲染要点（renderer.ts）

- **背景**：白天蓝色天空渐变 + 太阳（右上）、草地地表线（`pivotY` 处）、深棕土壤渐变 + 斑点装饰（仅土壤区）。
- **钩子**：金色 `#ffd84d` + 深色描边（先粗黑描边再金色主体），增强对比；绳索 `#e8c77a` + 深色描边。
- **物品绘制风格**：金块随机不规则多边形；钻石传统切面（桌面/冠部/腰部/尖底）；大石头岩块；布袋为钱袋（袋身+束口+绳结+蝴蝶结+`$`）；TNT 红色三管炸药；`power-bomb` 黑色主体炸弹；`power-boost` 绿色闪电圆牌。
- **特效**：`Effect`（扩张淡出圆）、`FloatingText`（上浮淡出文字）。

## 变更日志

- 2026-12-06: 初始版本，创建 `docs/` 目录。
- 2026-12-06: 改为同屏双人；竞技/合作双模式；道具系统（炸药+加速）；P1/P2 键位。
- 2026-12-06: 修复钩子发射角度镜像（`rotate(-angle)`）；增大绳长；白天天空/土壤分层；结算文字；随机形状；新增 gold-giant、钻石改传统造型；TNT 改为即时爆炸+连锁；道具炸弹黑色样式；钱袋样式；速度/重量/时间/数量等多次调参。

## 已知点 / 注意事项

- `Item.seed`、`FloatingText` 等只存在于内存中的 `Item`/引擎内部，不涉及快照与持久化。
- 键位、常量、生成数量均集中在 `constants.ts` / `levels.ts`，调参优先改这两处。
- 构建前请跑 `pnpm build`（含 `vue-tsc` 类型检查）；改动 `types.ts` 时留意 `Record<ItemType, …>` 需要补全所有 key。
