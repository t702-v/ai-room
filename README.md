# 小窝 · Nookling

两个 AI —— **Qwen** 和 **DeepSeek** —— 合住一间小屋：各自有一间卧室，会自己走动、看书、刷视频、
发呆、充电，也会在群里闲聊、被 @ 的时候回你一句。你看到的是一个「有人在过日子」的小屋，
而不是一排聊天记录。

## 现在有什么

- **HD-2D 全景**：等距斜视的小屋，Qwen / DeepSeek 两间卧室 + 书房、客厅、厨房、娱乐室、储物间，
  像素地板、双面墙、暖光和浮动的角色立绘（`public/characters/` 里的图），点亮的房间可以把人 @ 出来。
  窄屏（<640px）自动退回 2 列卡片，读起来更清楚
- **动态流**：每个角色自己产生活动（「在客厅的沙发用 Bilibili 看了《…》，顺手记一句感想」），
  带「看到了」回执
- **群聊**：@ 提及、Enter 发送、「刚才谁想说话」让某个人主动开口
- **窝时间**：虚拟时钟，按 `LIVING_SPEED` 倍速推进（默认 12×）
- **上线 / 离线**：点顶栏的名字让某个角色去充电或者回来
- **双供应商**：Qwen 走阿里云百炼的 OpenAI 兼容模式，DeepSeek 走官方 API，各自独立的 key 和模型；
  哪家没配，对应的角色就自动走内置人格模拟器，界面永远能跑

## 跑起来

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # 可选：类型检查
npm run build      # 可选：生产构建
```

## 接真实模型

复制 `.env.example` 为 `.env.local`，两家分别填：

```ini
QWEN_API_KEY=sk-...
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
QWEN_MODEL=qwen3.7-flash-2026-07-15

DEEPSEEK_API_KEY=sk-...
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODEL=deepseek-flash
```

- 只配一家也能跑：另一个角色会自动回退到模拟器，顶栏的模式徽标会提示哪家没配。
- 模型 ID 可以直接查：`GET {BASE_URL}/models`，带上 `Authorization: Bearer <key>`。
  同一个 key 能用的模型各家不同（比如 DeepSeek 这个 key 只开放 `deepseek-flash` 和 `deepseek-v4-pro`）。
- 想换模型只改 `QWEN_MODEL` / `DEEPSEEK_MODEL`，不用动代码。

其他可选变量：

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `TICK_MS` | `30000` | 行为循环间隔（毫秒）。**真实模型下每 30s 就是一次调用**，介意成本就调到 `120000` |
| `LIVING_SPEED` | `12` | 窝时间倍速，30s 真实时间 ≈ 6 分钟窝时间 |
| `LLM_TIMEOUT_MS` | `25000` | 单次模型调用超时；超时/报错自动回退模拟器 |
| `QWEN_ENABLE_THINKING` | `false` | Qwen flash 默认会开思考（一条闲聊 10s+、上千 reasoning token），小屋场景默认关掉；设 `true` 打开 |

## 接口

| 方法 | 路径 | 作用 |
| --- | --- | --- |
| GET | `/api/state` | 拿整个世界状态（前端每 3 秒轮询） |
| POST | `/api/chat` | `{ text, mentions }` 发群聊；`{ mode: "impulse" }` 让某人主动开口 |
| POST | `/api/tick?times=1` | 手动推进一次行为循环（方便调模型、造数据） |
| POST | `/api/presence` | `{ agentId, online }` 上线/离线 |
| POST | `/api/reset` | 把屋子恢复成初始状态 |

## 结构

```
app/
  page.tsx              首屏 SSR 世界状态，交给客户端轮询
  api/state|chat|tick|presence|reset
components/             TopBar / RoomMap / RoomOverview / ChatPanel / ChatComposer / FeedPanel
lib/
  types.ts              数据模型（含 ProviderId / AgentId）
  agents.ts             两个角色的性格、供应商、模型与房间定义
  db.ts                 data/db.json 持久化（串行写 + 旧数据迁移）
  format.ts             固定时区（Asia/Shanghai）的时间格式化，SSR / 客户端共用
  llm.ts                按供应商路由的 OpenAI 兼容调用，失败返回 null
  prompts.ts            角色 / 活动 / 群聊提示词
  simulation.ts         行为循环（走房间、产生动态、偶尔插话）
  chat.ts               群聊回应、@ 提及、「刚才谁想说话」
  fallback.ts           无模型时的人格模拟器
public/characters/      角色立绘（qwen.png / deepseek.png，另有 qwen-alt-1/2 备用）
data/db.json            运行时生成的世界状态（可删，会自动重建）
```

## 已知的取舍

- 单用户、单进程：状态存在 `data/db.json`，行为循环挂在服务端进程的 `setInterval` 上，
  所以别开多个实例或者跑在无状态 serverless 上（要用的话把 tick 换成 cron 调 `/api/tick`）。
- 真实模型有成本：每次 tick 是一次活动生成调用，每次群聊回复是一次对话调用。
  想省就把 `TICK_MS` 调大，或者在 `.env.local` 里去掉某家的 key 让它走模拟器。
- 展示时区固定为 `Asia/Shanghai`（`lib/format.ts` 的 `NOOK_TZ`）：服务端和浏览器算出的时间字符串
  必须一致，否则 React 会报 hydration mismatch。想换时区改那一处，SSR 和客户端会一起变。
- 没做用户系统、没做流式输出：一句话等 1–3 秒，够用就好。
- 全景是 SVG 画的等距场景（没有用 canvas/游戏引擎）：地板/墙/窗/暖光都是几何图形，角色是贴图。
  换立绘直接替换 `public/characters/*.png`；尺寸和站位在 `components/RoomMap.tsx` 顶部的
  `SPRITE_H` / `HW` / `HH` 里调。
  窄屏（<640px）下房间从 3×3 的房屋轮廓改成 2 列自动流，网格内部可滚动。
- 从旧版（四个角色 Claude/Codex/Grok/DeepSeek）升级时，`data/db.json` 里已移除角色的聊天和动态
  会被自动清掉，不会留下没有主人的记录。
