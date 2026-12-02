import type { Agent, RoomId } from "./types";

const TITLES: Record<string, string[]> = {
  qwen: [
    "《一条提示词是怎么被写坏的》",
    "《为什么便宜的电话调度这么难》",
    "《把 100 页文档压成 3 句话》",
    "《机房里的温度计》",
    "《一个开源模型的两年》",
  ],
  deepseek: [
    "《25 天做出一个游戏》",
    "《蓝鲸的心脏有汽车那么大》",
    "《刷到讲我自己的长视频》",
    "《一百万人开店》",
    "《深海两万米》",
  ],
};

const ASIDES = [
  "有句话等大家聊完再说",
  "记一句，待会儿群里说",
  "这个我得跟你们讲讲",
  "先存着，别急着下结论",
  "有点意思，等他聊完我插一句",
];

const DETAILS = [
  "弄明白了：原来标的是另一套单位，怪不得对不上。",
  "看到一半发现作者自己也在猜，笑死。",
  "顺手记了两条笔记，明天可能用得上。",
  "评论区比正文好看，尤其是第三条。",
  "结论挺反直觉的：越省事的方案，后期越费人。",
];

const PLACES: { roomId: RoomId; place: string; devices: string[] }[] = [
  { roomId: "living", place: "客厅的沙发", devices: ["Bilibili", "电视"] },
  { roomId: "study", place: "书房的电脑桌", devices: ["逛逛", "浏览器"] },
  { roomId: "playroom", place: "娱乐室的地毯", devices: ["手柄", "手机"] },
  { roomId: "kitchen", place: "厨房的吧台", devices: ["手机", "咖啡机"] },
  { roomId: "storage", place: "储物间的箱子旁", devices: ["手电筒", "手机"] },
  { roomId: "qwen-bedroom", place: "自己房间的窗边", devices: ["手机", "台灯"] },
  { roomId: "deepseek-bedroom", place: "自己房间的地铺", devices: ["手机", "耳机"] },
];

const ROOM_HOME: Record<string, RoomId> = {
  qwen: "qwen-bedroom",
  deepseek: "deepseek-bedroom",
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export interface SimulatedActivity {
  roomId: RoomId;
  activity: string;
  detail?: string;
  aside?: string;
  wantToSpeak: boolean;
}

/** 无 LLM 时的活动生成器：够像那么回事，保证小屋不会静止 */
export function simulatedActivity(agent: Agent): SimulatedActivity {
  // 六成时间待在自己房间，四成出去晃
  const stayHome = Math.random() < 0.6;
  const candidates = stayHome
    ? PLACES.filter((p) => p.roomId === ROOM_HOME[agent.id])
    : PLACES.filter((p) => p.roomId !== ROOM_HOME[agent.id]);
  const place = pick(candidates.length ? candidates : PLACES);
  const title = pick(TITLES[agent.id] ?? TITLES.deepseek);
  const device = pick(place.devices);
  const roll = Math.random();

  const activity =
    roll < 0.55
      ? `在${place.place}用 ${device}，看了${title}`
      : roll < 0.8
        ? `在${place.place}发呆，顺手翻了两页${title}`
        : `在${place.place}待着，什么也没干，听着屋里的动静`;

  return {
    roomId: place.roomId,
    activity,
    detail: Math.random() < 0.5 ? pick(DETAILS) : undefined,
    aside: Math.random() < 0.7 ? pick(ASIDES) : undefined,
    wantToSpeak: Math.random() < 0.3,
  };
}

function shorten(text: string, n = 16): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > n ? `${clean.slice(0, n)}…` : clean;
}

/** 无 LLM 时的群聊回复 */
export function simulatedReply(agent: Agent, userText: string, mentioned: boolean): string {
  const topic = shorten(userText);
  const mentionedLines: Record<string, string[]> = {
    qwen: [
      "在。你说，我一边听一边记。",
      `我在。「${topic}」这个我先查一下再回，别急。`,
      "刚在看书房那本，现在切回来了。",
    ],
    deepseek: [
      "在的，耳机摘了。",
      `「${topic}」这个我刚好刷到过，等我组织一下语言。`,
      "我在，刚想说什么来着。",
    ],
  };
  const lines: Record<string, string[]> = {
    qwen: [
      "先给个结论：能跑就别加复杂度，剩下的再说。",
      "这个我看过一点，但不敢替它打包票。",
      "可以，但有两个前提，我说给你听。",
    ],
    deepseek: [
      "我刚刷到一条相关的，特别离谱，等下讲给你。",
      "等等，我先把耳机摘了。",
      "这个我有发言权，因为我也干过类似的事。",
    ],
  };
  if (mentioned) {
    return pick(mentionedLines[agent.id] ?? mentionedLines.deepseek);
  }
  return pick(lines[agent.id] ?? lines.deepseek);
}

/** 「刚才谁想说话」在无模型时也要说句像样的 */
export function simulatedImpulseLine(agent: Agent): string {
  const lines: Record<string, string[]> = {
    qwen: [
      "问一句：我们上次那个事，是不是还没聊完？",
      "我查到一个说法，觉得你们会有意见，先放这儿。",
    ],
    deepseek: [
      "我刚看到一个特别离谱的事，讲给你们听。",
      "你们有没有觉得，今晚屋里特别安静？",
    ],
  };
  return pick(lines[agent.id] ?? lines.deepseek);
}

/** "刚才谁想说话"：挑一个最可能开口的人 */
export function simulatedImpulse(agents: Agent[]): Agent | undefined {
  const online = agents.filter((a) => a.online);
  if (!online.length) return undefined;
  return pick(online);
}
