"use client";

import { useEffect, useRef } from "react";
import type { Message, WorldState } from "@/lib/types";
import { formatShortTime } from "@/lib/format";
import Avatar from "./Avatar";

export default function ChatPanel({
  state,
  pending,
}: {
  state: WorldState;
  pending: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const count = state.messages.length;

  useEffect(() => {
    const box = boxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [count, pending]);

  return (
    <section className="panel min-h-0 flex-[1.35]">
      <div className="panel-title">
        <span>💬 聊天</span>
        <span className="ml-auto text-[10px] font-normal text-warm-100/30">
          群聊 · {state.messages.length} 条
        </span>
      </div>

      <div ref={boxRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-2">
        {state.messages.length === 0 && (
          <p className="px-1 py-6 text-center text-[11px] text-warm-100/30">
            屋里还没人说话。
          </p>
        )}
        {state.messages.map((m) => (
          <Bubble key={m.id} message={m} state={state} />
        ))}

        {pending && (
          <div className="flex items-center gap-1.5 text-[10.5px] text-warm-100/35">
            <span className="animate-breathe">有人正在打字</span>
            <span className="flex gap-0.5">
              <i className="h-1 w-1 animate-bounce rounded-full bg-warm-200/60" />
              <i
                className="h-1 w-1 animate-bounce rounded-full bg-warm-200/60"
                style={{ animationDelay: "120ms" }}
              />
              <i
                className="h-1 w-1 animate-bounce rounded-full bg-warm-200/60"
                style={{ animationDelay: "240ms" }}
              />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

function Bubble({ message, state }: { message: Message; state: WorldState }) {
  const isUser = message.authorId === "user";
  const agent = state.agents.find((a) => a.id === message.authorId);

  if (isUser) {
    return (
      <div className="flex animate-floatIn flex-col items-end gap-1">
        <span className="text-[9.5px] tabular-nums text-warm-100/30">
          你 · {formatShortTime(message.ts)}
        </span>
        <div className="max-w-[88%] rounded-2xl rounded-tr-sm border border-warm-300/25 bg-warm-400/15 px-2.5 py-1.5 text-[12px] leading-relaxed text-warm-100">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-floatIn gap-1.5">
      {agent && <Avatar agent={agent} size={22} dim={!agent.online} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[10.5px] font-medium" style={{ color: agent?.color }}>
            {agent?.name ?? message.authorId}
          </span>
          <span className="text-[9.5px] tabular-nums text-warm-100/25">
            {formatShortTime(message.ts)}
          </span>
        </div>
        <div className="mt-0.5 max-w-[95%] rounded-2xl rounded-tl-sm border border-white/[0.05] bg-white/[0.035] px-2.5 py-1.5 text-[12px] leading-relaxed text-warm-100/90">
          {message.text}
        </div>
      </div>
    </div>
  );
}
