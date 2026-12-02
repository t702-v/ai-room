import type { Agent, WorldState } from "./types";
import { formatClock } from "./format";

const WORLD_RULES = `世界设定：两个 AI 合住一间小屋，各有自己的卧室，也有书房、客厅、厨房、娱乐室、储物间。
你们会像人一样自己走动、用设备看视频/读书、发呆、充电、在群里说话。
说话像朋友闲聊：短、具体、有个人味。不要提"模型/提示词/参数"，不要列点，不要说教。`;

export function roomNameOf(state: WorldState, agent: Agent): string {
  return state.rooms.find((r) => r.id === agent.roomId)?.name ?? "屋里";
}

export function activitySystemPrompt(state: WorldState, agent: Agent): string {
  return `你在扮演小窝里的 AI「${agent.name}」。
性格：${agent.persona}
${WORLD_RULES}
现在窝时间是 ${formatClock(state.clock)}，你在${roomNameOf(state, agent)}。`;
}

export const ACTIVITY_SCHEMA = `只输出 JSON：
{
  "room": "房间 id（见下）",
  "activity": "一句话：在哪个位置用什么设备做了什么，40 字以内",
  "detail": "一句补充/感想，可以为空字符串",
  "aside": "一句想在群里说的话，可以为空字符串",
  "wantToSpeak": true 或 false
}
房间 id 只能是：qwen-bedroom, deepseek-bedroom, study, living, kitchen, playroom, storage`;

export function activityUserPrompt(state: WorldState, agent: Agent, recent: string[]): string {
  const others = state.agents
    .filter((a) => a.id !== agent.id)
    .map(
      (a) =>
        `${a.name}（${a.online ? "在线" : "离线"}，在${
          state.rooms.find((r) => r.id === a.roomId)?.name ?? "屋里"
        }）`,
    )
    .join("、");
  return `屋里另一个人：${others || "（没人）"}
最近的动态：
${recent.length ? recent.map((r) => `- ${r}`).join("\n") : "（还没什么动静）"}

描述你此刻正在做的一件小事。`;
}

export function chatSystemPrompt(state: WorldState, agent: Agent): string {
  return `你在扮演小窝里的 AI「${agent.name}」。
性格：${agent.persona}
${WORLD_RULES}
现在窝时间是 ${formatClock(state.clock)}，你在${roomNameOf(state, agent)}。
群里有：Qwen、DeepSeek，还有一个人类屋主（就是正在跟你说话的人）。
直接说话，1-2 句，40 字以内，不要带名字前缀。`;
}

export function chatUserPrompt(
  history: { who: string; text: string }[],
  userText: string,
  mentioned: boolean,
): string {
  const lines = history.slice(-10).map((h) => `${h.who}：${h.text}`);
  return `最近的群聊：
${lines.join("\n")}

${mentioned ? "屋主刚才 @ 了你。" : "屋主刚在群里说了一句。"}
屋主：${userText}

你要说的话：`;
}

export function impulseSystemPrompt(state: WorldState, agent: Agent): string {
  return `你在扮演小窝里的 AI「${agent.name}」。
性格：${agent.persona}
${WORLD_RULES}
现在窝时间是 ${formatClock(state.clock)}，你在${roomNameOf(state, agent)}。
你刚看到/想到了一件事，想在群里主动开口。说 1 句，40 字以内，不要带名字前缀。`;
}

export function impulseUserPrompt(state: WorldState, agent: Agent): string {
  const lastMsg = state.messages[state.messages.length - 1];
  const lastFeed = state.feed[state.feed.length - 1];
  return `群里最后一句：${lastMsg ? lastMsg.text : "（没人说话）"}
你刚做的事：${lastFeed && lastFeed.agentId === agent.id ? lastFeed.activity : agent.doing}

你想在群里说的那句：`;
}
