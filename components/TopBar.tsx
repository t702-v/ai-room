"use client";
import type { AgentId, WorldState } from "@/lib/types";
import { formatClock } from "@/lib/format";
import Avatar from "./Avatar";
import Icon from "./Icon";
export default function TopBar({ state, onTogglePresence, onReset, connected }: { state: WorldState; onTogglePresence: (agentId: AgentId, online: boolean) => void; onReset: () => void; connected: boolean }) {
  return <header className="topbar"><a className="brand" href="/" aria-label="小窝首页"><span className="brand-mark"><Icon name="home" size={23} /></span><span>小窝<small>NOOKLING</small></span></a><div className="topbar-divider" /><div className="house-clock"><span>小窝时间</span><strong>{formatClock(state.clock)}</strong><small>{state.speed}× 慢生活</small></div><div className="residents-bar"><span>在家的朋友</span>{state.agents.map(a => <button key={a.id} type="button" onClick={() => onTogglePresence(a.id, !a.online)} aria-pressed={a.online} title={a.online ? `让 ${a.name} 去休息` : `叫 ${a.name} 回家`}><Avatar agent={a} size={25} dim={!a.online} />{a.name}<i className={a.online ? "online" : ""} /></button>)}</div><div className="connection-state" title={connected ? state.llm.note : "正在尝试重新连接小窝"}><i className={connected ? "online" : ""} />{!connected ? "重新连接中" : state.llm.mode === "live" ? "模型已连接" : "模拟生活中"}</div><button className="icon-button reset-house" type="button" onClick={onReset} title="重置小窝" aria-label="重置小窝"><Icon name="reset" size={17} /></button></header>;
}
