import { mutateState, newId, readState } from "./db";
import { simulatedImpulse, simulatedImpulseLine, simulatedReply } from "./fallback";
import { complete, llmInfo } from "./llm";
import { chatSystemPrompt, chatUserPrompt, impulseSystemPrompt, impulseUserPrompt } from "./prompts";
import type { Agent, AgentId, Message } from "./types";

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clean(text: string, max = 120): string {
  return text
    .replace(/^["“]|["”]$/g, "")
    .replace(new RegExp(`^(Qwen|DeepSeek)\\s*[:：]\\s*`, "i"), "")
    .trim()
    .slice(0, max);
}

function historyOf(messages: Message[], agents: Agent[]) {
  return messages.slice(-12).map((m) => ({
    who:
      m.authorId === "user"
        ? "屋主"
        : (agents.find((a) => a.id === m.authorId)?.name ?? m.authorId),
    text: m.text,
  }));
}

/** 屋主在群里说了一句，挑人接话，写入回复 */
export async function handleUserMessage(
  text: string,
  mentions: AgentId[],
): Promise<{ userMessage: Message; replies: Message[] }> {
  const userMessage = await mutateState((state) => {
    const msg: Message = {
      id: newId("msg"),
      authorId: "user",
      text,
      ts: state.clock,
      mentions,
    };
    state.messages.push(msg);
    return msg;
  });

  const snapshot = readState();
  const online = snapshot.agents.filter((a) => a.online);
  const mentionedOnline = mentions
    .map((id) => online.find((a) => a.id === id))
    .filter((a): a is Agent => Boolean(a));

  let responders: Agent[];
  if (mentionedOnline.length) {
    responders = mentionedOnline.slice(0, 2);
  } else if (online.length && Math.random() < 0.88) {
    responders = [pick(online)];
  } else {
    responders = [];
  }

  const replies: Message[] = [];
  const history = historyOf(snapshot.messages, snapshot.agents);
  for (const agent of responders) {
    let raw: string | null = null;
    if (llmInfo().configured) {
      raw = await complete({
        provider: agent.provider,
      model: agent.model,
        system: chatSystemPrompt(snapshot, agent),
        user: chatUserPrompt(history, text, mentions.includes(agent.id)),
        temperature: 0.95,
        maxTokens: 160,
      });
    }
    const content = raw ? clean(raw) : simulatedReply(agent, text, mentions.includes(agent.id));
    if (!content) continue;

    const saved = await mutateState((state) => {
      const msg: Message = {
        id: newId("msg"),
        authorId: agent.id,
        text: content,
        ts: state.clock,
        mentions: [],
      };
      state.messages.push(msg);
      const live = state.agents.find((a) => a.id === agent.id);
      if (live) {
        live.lastActiveAt = state.clock;
        live.doing = `在群里回了一句`;
      }
      return msg;
    });
    replies.push(saved);
    history.push({ who: agent.name, text: content });
  }

  return { userMessage, replies };
}

/** 「刚才谁想说话」：让一个角色主动在群里开口 */
export async function triggerImpulse(): Promise<{ agent: Agent; message: Message } | null> {
  const snapshot = readState();
  const online = snapshot.agents.filter((a) => a.online);
  if (!online.length) return null;

  const agent = simulatedImpulse(online);
  if (!agent) return null;

  let raw: string | null = null;
  if (llmInfo().configured) {
    raw = await complete({
      provider: agent.provider,
      model: agent.model,
      system: impulseSystemPrompt(snapshot, agent),
      user: impulseUserPrompt(snapshot, agent),
      temperature: 1,
      maxTokens: 140,
    });
  }
  const content = raw ? clean(raw) : simulatedImpulseLine(agent);
  if (!content) return null;

  const message = await mutateState((state) => {
    const msg: Message = {
      id: newId("msg"),
      authorId: agent.id,
      text: content,
      ts: state.clock,
      mentions: [],
    };
    state.messages.push(msg);
    return msg;
  });

  return { agent, message };
}
