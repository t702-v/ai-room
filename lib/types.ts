export type ProviderId = "qwen" | "deepseek";

export type AgentId = "qwen" | "deepseek";

export type RoomId =
  | "qwen-bedroom"
  | "deepseek-bedroom"
  | "study"
  | "living"
  | "kitchen"
  | "playroom"
  | "storage";

export type AuthorId = AgentId | "user";

export interface Agent {
  id: AgentId;
  name: string;
  emoji: string;
  color: string;
  persona: string;
  /** 这个角色跑在哪家供应商上 */
  provider: ProviderId;
  /** 供应商侧的模型 ID */
  model: string;
  /** 自己的卧室 */
  home: RoomId;
  /** 此刻所在房间 */
  roomId: RoomId;
  online: boolean;
  /** 此刻在干嘛，一句话 */
  doing: string;
  /** 虚拟时间里的最后活跃时间戳 */
  lastActiveAt: number;
}

export interface Room {
  id: RoomId;
  name: string;
  /** 房间里的家具/氛围装饰 */
  props: string[];
  /** 归属者卧室 */
  owner?: AgentId;
  /** 平面图网格位置 [col, row] */
  grid: [number, number];
}

export interface Message {
  id: string;
  authorId: AuthorId;
  text: string;
  ts: number;
  mentions: AgentId[];
}

export type FeedKind = "activity" | "chat" | "idle" | "offline";

export interface FeedItem {
  id: string;
  agentId: AgentId;
  kind: FeedKind;
  ts: number;
  roomId: RoomId | null;
  /** "在客厅的沙发用 Bilibili，看了《…》" */
  activity: string;
  /** 一句补充：摘录、感想、冷知识 */
  detail?: string;
  /** 想对大家说的话，等聊完再说 */
  aside?: string;
}

export interface WorldState {
  agents: Agent[];
  rooms: Room[];
  messages: Message[];
  feed: FeedItem[];
  /** 窝时间：虚拟时钟（毫秒时间戳） */
  clock: number;
  /** 上次推进虚拟时钟的真实时间，用来算 delta */
  lastTickAt: number;
  /** 虚拟时间倍速 */
  speed: number;
  /** 服务端是否有可用的 LLM */
  llm: { configured: boolean; mode: "live" | "simulated"; note: string };
}
