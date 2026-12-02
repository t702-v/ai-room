import { ROOMS } from "./agents";
import { mutateState, newId, readState } from "./db";
import { simulatedActivity } from "./fallback";
import { completeJson, llmInfo } from "./llm";
import { ACTIVITY_SCHEMA, activitySystemPrompt, activityUserPrompt } from "./prompts";
import type { Agent, AgentId, FeedItem, RoomId } from "./types";

const TICK_MS = Number(process.env.TICK_MS || 30000);
const ROOM_IDS = new Set<string>(ROOMS.map((r) => r.id));

declare global {
  // eslint-disable-next-line no-var
  var __nooklingLoop: boolean | undefined;
}

interface ActivityPlan {
  roomId: RoomId;
  activity: string;
  detail?: string;
  aside?: string;
  wantToSpeak: boolean;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function nameOf(agents: Agent[], id: AgentId): string {
  return agents.find((a) => a.id === id)?.name ?? id;
}

/** 让某个角色自己过一会儿，产生一条动态；返回新动态，没事发生就返回 null */
export async function tickOnce(): Promise<FeedItem | null> {
  const snapshot = readState();
  const online = snapshot.agents.filter((a) => a.online);
  if (!online.length) {
    await advanceClockOnly();
    return null;
  }

  const agent = pick(online);
  const recent = snapshot.feed
    .slice(-6)
    .map((f) => `${nameOf(snapshot.agents, f.agentId)}：${f.activity}`);

  let plan: ActivityPlan | null = null;
  if (llmInfo().configured) {
    const json = await completeJson<{
      room?: string;
      activity?: string;
      detail?: string;
      aside?: string;
      wantToSpeak?: boolean;
    }>({
      provider: agent.provider,
      model: agent.model,
      system: `${activitySystemPrompt(snapshot, agent)}\n\n${ACTIVITY_SCHEMA}`,
      user: activityUserPrompt(snapshot, agent, recent),
      temperature: 1,
      maxTokens: 320,
    });
    if (json && typeof json.activity === "string" && json.activity.trim()) {
      plan = {
        roomId: ROOM_IDS.has(String(json.room)) ? (json.room as RoomId) : agent.roomId,
        activity: json.activity.trim().slice(0, 80),
        detail: json.detail?.trim() ? json.detail.trim().slice(0, 120) : undefined,
        aside: json.aside?.trim() ? json.aside.trim().slice(0, 80) : undefined,
        wantToSpeak: Boolean(json.wantToSpeak),
      };
    }
  }
  if (!plan) plan = simulatedActivity(agent);

  const finalPlan = plan;
  return mutateState((state) => {
    advanceClock(state);

    const live = state.agents.find((a) => a.id === agent.id);
    if (!live) return null;

    live.roomId = finalPlan.roomId;
    live.doing = finalPlan.activity;
    live.lastActiveAt = state.clock;

    const item: FeedItem = {
      id: newId("feed"),
      agentId: agent.id,
      kind: "activity",
      ts: state.clock,
      roomId: finalPlan.roomId,
      activity: finalPlan.activity,
      detail: finalPlan.detail,
      aside: finalPlan.aside,
    };
    state.feed.push(item);

    if (finalPlan.wantToSpeak && finalPlan.aside) {
      state.messages.push({
        id: newId("msg"),
        authorId: agent.id,
        text: finalPlan.aside,
        ts: state.clock,
        mentions: [],
      });
    }
    return item;
  });
}

/** 服务停了一整晚再开，也不该让窝时间按倍速飞出去：最多补 2 小时真实时间 */
const MAX_CLOCK_JUMP_MS = 2 * 60 * 60 * 1000;

function advanceClock(state: { clock: number; lastTickAt: number; speed: number }) {
  const now = Date.now();
  if (!state.lastTickAt) state.lastTickAt = now;
  const elapsed = Math.min(MAX_CLOCK_JUMP_MS, Math.max(0, now - state.lastTickAt));
  state.clock += Math.round(elapsed * (state.speed || 1));
  state.lastTickAt = now;
}

async function advanceClockOnly() {
  await mutateState((state) => advanceClock(state));
}

/** 顶栏点名字：上线 / 离线 */
export async function setPresence(agentId: AgentId, online: boolean) {
  return mutateState((state) => {
    const agent = state.agents.find((a) => a.id === agentId);
    if (!agent) return null;
    agent.online = online;
    agent.roomId = agent.home;
    agent.doing = online ? "刚上线，在房间里转了一圈" : "离线";
    agent.lastActiveAt = state.clock;
    state.feed.push({
      id: newId("feed"),
      agentId,
      kind: online ? "idle" : "offline",
      ts: state.clock,
      roomId: online ? agent.home : null,
      activity: online ? "上线了" : "离线了",
      detail: online ? "屋里又多了一个人。" : "说是去充电，谁知道呢。",
    });
    return agent;
  });
}

/** 后台行为循环：第一次被调用时启动 */
export function ensureLoop() {
  if (globalThis.__nooklingLoop) return;
  globalThis.__nooklingLoop = true;
  const timer = setInterval(() => {
    tickOnce().catch((err) => console.error("[nookling] tick 失败", err));
  }, TICK_MS);
  // Node 下别让定时器挡住进程退出
  (timer as unknown as { unref?: () => void }).unref?.();
  const kick = setTimeout(() => {
    tickOnce().catch((err) => console.error("[nookling] 首次 tick 失败", err));
  }, 1500) as unknown as { unref?: () => void };
  kick.unref?.();
}
