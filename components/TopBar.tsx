"use client";

import type { AgentId, WorldState } from "@/lib/types";
import { formatClock } from "@/lib/format";
import Avatar from "./Avatar";

export default function TopBar({
  state,
  onTogglePresence,
  onReset,
}: {
  state: WorldState;
  onTogglePresence: (agentId: AgentId, online: boolean) => void;
  onReset: () => void;
}) {
  const home = state.agents.filter((a) => a.online);

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.06] bg-night-800/70 px-4 py-2.5 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <span className="text-lg leading-none">🏠</span>
        <div className="leading-tight">
          <div className="text-[14px] font-semibold text-warm-100">
            小窝
            <span className="ml-1.5 text-[10px] font-normal tracking-wide text-warm-100/35">
              Nookling
            </span>
          </div>
          <div className="text-[10px] tabular-nums text-warm-100/40">
            窝时间 {formatClock(state.clock)}
          </div>
        </div>
      </div>

      <div className="hidden h-7 w-px bg-white/10 sm:block" />

      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-warm-100/35">在家</span>
        {state.agents.map((agent) => (
          <button
            key={agent.id}
            type="button"
            onClick={() => onTogglePresence(agent.id, !agent.online)}
            title={agent.online ? `让 ${agent.name} 去充电（离线）` : `让 ${agent.name} 上线`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] transition ${
              agent.online
                ? "border-white/10 bg-white/[0.04] text-warm-100/85 hover:border-warm-300/40"
                : "border-white/[0.05] bg-transparent text-white/25 hover:border-white/15 hover:text-white/40"
            }`}
          >
            <Avatar agent={agent} size={16} dim={!agent.online} />
            {agent.name}
            {!agent.online && <span className="text-[10px]">· 离线</span>}
          </button>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span
          className="chip"
          title={state.llm.note}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: state.llm.mode === "live" ? "#7ee787" : "#ffd9a0" }}
          />
          {state.llm.mode === "live" ? "模型已连接" : "人格模拟器"}
        </span>
        <span className="chip hidden sm:inline-flex">
          在家 {home.length}/{state.agents.length}
        </span>
        <button type="button" onClick={onReset} className="chip" title="把屋子恢复成初始状态">
          重置
        </button>
      </div>
    </header>
  );
}
