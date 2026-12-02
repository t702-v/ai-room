"use client";

import { useState } from "react";
import type { AgentId, WorldState } from "@/lib/types";
import Avatar from "./Avatar";

export default function ChatComposer({
  state,
  mentions,
  onMentionsChange,
  onSend,
  onImpulse,
  pending,
}: {
  state: WorldState;
  mentions: AgentId[];
  onMentionsChange: (ids: AgentId[]) => void;
  onSend: (text: string) => void;
  onImpulse: () => void;
  pending: boolean;
}) {
  const [text, setText] = useState("");
  const online = state.agents.filter((a) => a.online);

  const toggleMention = (id: AgentId) => {
    onMentionsChange(
      mentions.includes(id) ? mentions.filter((m) => m !== id) : [...mentions, id],
    );
  };

  const submit = () => {
    const value = text.trim();
    if (!value || pending) return;
    onSend(value);
    setText("");
  };

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-night-700/70 px-3 py-2.5 shadow-lamp backdrop-blur-sm">
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] text-warm-100/30">@</span>
        {online.map((agent) => (
          <button
            key={agent.id}
            type="button"
            onClick={() => toggleMention(agent.id)}
            className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10.5px] transition ${
              mentions.includes(agent.id)
                ? "border-warm-300/50 bg-warm-400/15 text-warm-100"
                : "border-white/10 bg-white/[0.03] text-warm-100/55 hover:border-white/25"
            }`}
          >
            <Avatar agent={agent} size={14} />
            {agent.name}
          </button>
        ))}
        {!online.length && <span className="text-[10.5px] text-warm-100/30">没人醒着</span>}
      </div>

      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder="跟家里说点什么…"
          className="min-h-[42px] flex-1 resize-none rounded-xl border border-white/[0.06] bg-black/20 px-2.5 py-2 text-[12px] leading-relaxed text-warm-100 placeholder:text-warm-100/25 focus:border-warm-300/35 focus:outline-none"
        />
        <button
          type="button"
          onClick={submit}
          disabled={pending || !text.trim()}
          className="h-[42px] shrink-0 rounded-xl border border-warm-300/30 bg-warm-400/20 px-3.5 text-[12px] text-warm-100 transition hover:bg-warm-400/30 disabled:cursor-not-allowed disabled:opacity-35"
        >
          {pending ? "…" : "说"}
        </button>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onImpulse}
          disabled={pending}
          className="chip disabled:opacity-35"
          title="让一个人把憋着的那句话说出来"
        >
          🫧 刚才谁想说话
        </button>
        <span className="ml-auto text-[9.5px] text-warm-100/25">
          Enter 发送 · Shift+Enter 换行
        </span>
      </div>
    </section>
  );
}
