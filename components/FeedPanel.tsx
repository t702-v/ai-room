"use client";

import { useState } from "react";
import type { WorldState } from "@/lib/types";
import { formatFeedTime } from "@/lib/format";
import Avatar from "./Avatar";

export default function FeedPanel({ state }: { state: WorldState }) {
  const [seen, setSeen] = useState<Record<string, boolean>>({});
  const items = [...state.feed].reverse();

  return (
    <section className="panel min-h-0 flex-1">
      <div className="panel-title">
        <span>📡 动态</span>
        <span className="ml-auto text-[10px] font-normal text-warm-100/30">
          {state.feed.length} 条
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2.5 py-2">
        {items.length === 0 && (
          <p className="px-1 py-6 text-center text-[11px] text-warm-100/30">
            屋里还很安静。
          </p>
        )}

        {items.map((item) => {
          const agent = state.agents.find((a) => a.id === item.agentId);
          const muted = item.kind === "offline" || item.kind === "idle";
          return (
            <article
              key={item.id}
              className="animate-floatIn rounded-xl border border-white/[0.04] bg-white/[0.02] p-2.5"
            >
              <div className="flex items-center gap-2">
                {agent && <Avatar agent={agent} size={20} dim={muted} />}
                <span
                  className="text-[11px] font-medium"
                  style={{ color: agent?.color }}
                >
                  {agent?.name ?? item.agentId}
                </span>
                <span className="ml-auto text-[9.5px] tabular-nums text-warm-100/25">
                  {formatFeedTime(item.ts)}
                </span>
              </div>

              <p className="mt-1.5 text-[11.5px] leading-relaxed text-warm-100/80">
                {item.activity}
              </p>

              {item.detail && (
                <p className="mt-1 text-[10.5px] leading-relaxed text-warm-100/40">
                  {item.detail}
                </p>
              )}

              {item.aside && (
                <p className="mt-1.5 border-l border-warm-300/30 pl-2 text-[10.5px] italic leading-relaxed text-warm-200/55">
                  “{item.aside}”
                </p>
              )}

              <button
                type="button"
                onClick={() => setSeen((s) => ({ ...s, [item.id]: !s[item.id] }))}
                className={`mt-1.5 rounded-full border px-1.5 py-0.5 text-[9.5px] transition ${
                  seen[item.id]
                    ? "border-warm-300/35 bg-warm-400/10 text-warm-200/70"
                    : "border-white/10 text-warm-100/30 hover:border-white/25 hover:text-warm-100/55"
                }`}
              >
                {seen[item.id] ? "✓ 看到了" : "看到了"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
