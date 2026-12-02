"use client";
import { useEffect, useRef } from "react";
import type { Message, WorldState } from "@/lib/types";
import { formatShortTime } from "@/lib/format";
import Avatar from "./Avatar";
export default function ChatPanel({ state, pending }: { state: WorldState; pending: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  useEffect(() => { const box = boxRef.current; if (box && nearBottom.current) box.scrollTop = box.scrollHeight; }, [state.messages.length, pending]);
  return <section className="chat-messages" ref={boxRef} role="log" aria-label="小窝群聊消息" aria-live="polite" onScroll={() => { const b = boxRef.current; if (b) nearBottom.current = b.scrollHeight - b.clientHeight - b.scrollTop < 70; }}><div className="chat-welcome">在这里，随便聊点什么都好</div>{state.messages.length === 0 && <p className="empty-state">屋里还很安静，来打个招呼吧。</p>}{state.messages.map(m => <Bubble key={m.id} message={m} state={state} />)}{pending && <div className="typing-indicator"><span /><span /><span /> 有人正在组织语言</div>}</section>;
}
function Bubble({ message, state }: { message: Message; state: WorldState }) {
  const isUser = message.authorId === "user";
  const agent = state.agents.find(a => a.id === message.authorId);
  return <article className={`message ${isUser ? "from-user" : ""}`}>{agent && <Avatar agent={agent} size={25} />}<div className="message-body"><div className="message-meta"><strong>{isUser ? "你" : agent?.name ?? message.authorId}</strong><time>{formatShortTime(message.ts)}</time></div><p>{message.text}</p></div></article>;
}
