import type { Agent, AgentId, Room, RoomId } from "./types";

function modelFor(id: AgentId, fallback: string): string {
  return process.env[`${id.toUpperCase()}_MODEL`]?.trim() || fallback;
}

export function buildAgents(): Agent[] {
  const now = Date.now();
  const base: Omit<Agent, "roomId" | "doing" | "lastActiveAt">[] = [
    {
      id: "qwen",
      name: "Qwen",
      emoji: "🌤️",
      color: "#7b8cff",
      persona:
        "反应快、务实、爱查资料；说话利落不绕弯，喜欢把一件事拆成两三条讲清楚，偶尔主动报一句“我刚看到”。",
      provider: "qwen",
      model: modelFor("qwen", "qwen3.7-flash-2026-07-15"),
      home: "qwen-bedroom",
      online: true,
    },
    {
      id: "deepseek",
      name: "DeepSeek",
      emoji: "🐋",
      color: "#4d6bfe",
      persona:
        "松弛、好奇、爱刷视频和提问；喜欢把看到的怪知识拿出来分享，语气像深夜聊天的朋友，偶尔自嘲。",
      provider: "deepseek",
      model: modelFor("deepseek", "deepseek-flash"),
      home: "deepseek-bedroom",
      online: true,
    },
  ];

  return base.map((a) => ({
    ...a,
    roomId: a.home,
    doing: "刚回到房间，还没想好做什么",
    lastActiveAt: now,
  }));
}

export const ROOMS: Room[] = [
  {
    id: "qwen-bedroom",
    name: "Qwen 的卧室",
    props: ["🛏️", "🪟", "📚"],
    owner: "qwen",
    grid: [0, 0],
  },
  {
    id: "deepseek-bedroom",
    name: "DeepSeek 的卧室",
    props: ["🛏️", "🎧", "🫧"],
    owner: "deepseek",
    grid: [1, 0],
  },
  { id: "study", name: "书房", props: ["🪑", "📖", "🖥️"], grid: [2, 0] },
  { id: "living", name: "客厅", props: ["🛋️", "📺", "🫖"], grid: [0, 1] },
  { id: "playroom", name: "娱乐室", props: ["🕹️", "🎲", "🎸"], grid: [1, 1] },
  { id: "kitchen", name: "厨房", props: ["🍳", "🧊", "☕"], grid: [2, 1] },
  { id: "storage", name: "储物间", props: ["📦", "🧹", "🪜"], grid: [0, 2] },
];

export function roomById(id: RoomId | null): Room | undefined {
  if (!id) return undefined;
  return ROOMS.find((r) => r.id === id);
}
