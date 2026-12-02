"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ChatComposer from "./ChatComposer";
import ChatPanel from "./ChatPanel";
import FeedPanel from "./FeedPanel";
import RoomMap from "./RoomMap";
import RoomOverview from "./RoomOverview";
import TopBar from "./TopBar";
import Avatar from "./Avatar";
import Icon from "./Icon";
import type { AgentId, RoomId, WorldState } from "@/lib/types";

async function request(path: string, body?: unknown) {
  const res = await fetch(path, { ...(body !== undefined ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" as const }), signal: AbortSignal.timeout(body === undefined ? 10000 : 65000) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "小窝暂时没回应，请稍后再试");
  return data;
}

export default function HomeClient({ initialState }: { initialState: WorldState }) {
  const [state, setState] = useState(initialState);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const stateVersion = useRef(0);
  const refreshSequence = useRef(0);
  const [mentions, setMentions] = useState<AgentId[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [connected, setConnected] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<RoomId | null>(null);
  const [day, setDay] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [tab, setTab] = useState<"feed" | "rooms">("feed");
  const [chatOpen, setChatOpen] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const refresh = useCallback(async () => {
    const version = stateVersion.current;
    const sequence = ++refreshSequence.current;
    try { const next = await request("/api/state") as WorldState; if (version === stateVersion.current && sequence === refreshSequence.current) { setState(next); setConnected(true); } }
    catch { if (sequence === refreshSequence.current) setConnected(false); }
  }, []);
  useEffect(() => { if (window.matchMedia("(max-width: 760px)").matches) setSidebar(false); }, []);
  useEffect(() => { const timer = window.setInterval(() => { if (!busy.current && document.visibilityState === "visible") void refresh(); }, 3000); return () => window.clearInterval(timer); }, [refresh]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 4000); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => { const changed = () => setFullscreen(Boolean(document.fullscreenElement)); document.addEventListener("fullscreenchange", changed); return () => document.removeEventListener("fullscreenchange", changed); }, []);
  useEffect(() => { const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { setSelectedRoom(null); if (!busy.current) setResetOpen(false); } }; window.addEventListener("keydown", escape); return () => window.removeEventListener("keydown", escape); }, []);
  const addMentions = (ids: AgentId[]) => { setMentions(prev => Array.from(new Set([...prev, ...ids]))); setChatOpen(true); setToast(`和 ${ids.map(id => state.agents.find(a => a.id === id)?.name).join("、")} 说点什么吧`); };
  const send = async (text: string): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true; stateVersion.current++; setPending(true);
    const picked = [...mentions];
    const temporaryId = `tmp_${Date.now()}`;
    setState(prev => ({ ...prev, messages: [...prev.messages, { id: temporaryId, authorId: "user", text, ts: prev.clock, mentions: picked }] }));
    let success = false;
    try { await request("/api/chat", { text, mentions: picked }); setMentions([]); success = true; }
    catch (error) { setState(prev => ({ ...prev, messages: prev.messages.filter(m => m.id !== temporaryId) })); setToast(error instanceof Error ? error.message : "消息没送到，内容已为你保留"); }
    await refresh(); busy.current = false; setPending(false); return success;
  };
  const impulse = async () => {
    if (busy.current) return;
    busy.current = true; stateVersion.current++; setPending(true);
    try { const data = await request("/api/chat", { mode: "impulse" }); setToast(data.agent ? `${data.agent.name} 有话想说` : data.error || "大家现在想安静待一会儿"); }
    catch (e) { setToast(e instanceof Error ? e.message : "网络断了一下"); }
    await refresh(); busy.current = false; setPending(false);
  };
  const togglePresence = async (agentId: AgentId, online: boolean) => {
    if (busy.current) { setToast("等这句话说完，再安排室友休息吧"); return; }
    busy.current = true; stateVersion.current++;
    try { await request("/api/presence", { agentId, online }); setToast(`${state.agents.find(a => a.id === agentId)?.name} ${online ? "回到小窝了" : "去休息了"}`); if (!online) setMentions(prev => prev.filter(id => id !== agentId)); }
    catch (e) { setToast(e instanceof Error ? e.message : "没改成，稍后再试"); }
    await refresh(); busy.current = false;
  };
  const reset = async () => {
    if (busy.current) return;
    busy.current = true; stateVersion.current++; setResetting(true);
    try { const data = await request("/api/reset", {}); setState(data.state); setMentions([]); setSelectedRoom(null); setResetOpen(false); setToast("小窝又是崭新的一天"); }
    catch (e) { setToast(e instanceof Error ? e.message : "重置失败"); }
    busy.current = false; setResetting(false);
  };
  const toggleFullscreen = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await shell.current?.requestFullscreen(); } catch { setToast("当前浏览器暂不支持全屏"); } };
  const selectRoom = (id: RoomId | null) => { setSelectedRoom(id); if (id && window.matchMedia("(max-width: 760px)").matches) setSidebar(false); };
  return <div ref={shell} className={`nook-app ${day ? "day-mode" : ""}`}>
    <TopBar state={state} connected={connected} onTogglePresence={togglePresence} onReset={() => { if (!busy.current) setResetOpen(true); else setToast("等当前操作结束后再重置吧"); }} />
    <main className={`living-layout ${sidebar ? "" : "sidebar-hidden"}`}>
      <div className="world-stage"><RoomMap state={state} selectedRoom={selectedRoom} onSelectRoom={selectRoom} onMention={addMentions} day={day} />
        <div className={`chat-dock ${chatOpen ? "" : "minimized"}`}><button type="button" className="chat-dock-heading" onClick={() => setChatOpen(!chatOpen)} aria-expanded={chatOpen}><span><Icon name="chat" size={16} />小窝聊天室<i className="live-dot" /></span><small>{chatOpen ? "收起 −" : "展开 ＋"}</small></button>{chatOpen && <><ChatPanel state={state} pending={pending} /><ChatComposer state={state} mentions={mentions} onMentionsChange={setMentions} onSend={send} onImpulse={impulse} pending={pending} /></>}</div>
        <div className="scene-toolbar"><button type="button" className={sidebar && tab === "feed" ? "active" : ""} aria-label="显示或收起小窝动态" title="小窝动态" onClick={() => { setSidebar(!(sidebar && tab === "feed")); setTab("feed"); }}><Icon name="activity" /></button><button type="button" className={sidebar && tab === "rooms" ? "active" : ""} aria-label="显示或收起房间一览" title="房间与室友" onClick={() => { setSidebar(!(sidebar && tab === "rooms")); setTab("rooms"); }}><Icon name="people" /></button><span /><button type="button" aria-label={day ? "切换夜晚场景" : "切换白天场景"} title={day ? "切换夜晚" : "切换白天"} onClick={() => setDay(!day)}><Icon name={day ? "moon" : "sun"} /></button><button type="button" aria-label={fullscreen ? "退出全屏" : "全屏显示"} title="全屏" onClick={toggleFullscreen}><Icon name="expand" /></button></div>
      </div>
      {sidebar && <aside className="side-panel"><div className="side-heading"><span className="eyebrow">LIFE IN THE NOOK</span><h2>小窝日常<span>每一件小事，都值得记住</span></h2></div><div className="side-tabs"><button type="button" className={tab === "feed" ? "active" : ""} onClick={() => setTab("feed")}><Icon name="activity" size={15} />动态<span>{state.feed.length}</span></button><button type="button" className={tab === "rooms" ? "active" : ""} onClick={() => setTab("rooms")}><Icon name="home" size={15} />房间</button><button type="button" className="side-close" aria-label="收起侧栏" onClick={() => setSidebar(false)}><Icon name="close" size={15} /></button></div>{tab === "feed" ? <FeedPanel state={state} onSelectRoom={selectRoom} /> : <div className="rooms-scroll"><div className="resident-summary"><h3>在同一个屋檐下</h3>{state.agents.map(a => <div className="resident-card" key={a.id}><Avatar agent={a} size={42} /><div><strong>{a.name}<i className={a.online ? "live-dot" : "offline-dot"} /></strong><p>{a.online ? a.doing : "休息中，晚点再来"}</p></div><button type="button" onClick={() => { if (a.online) { addMentions([a.id]); if (window.matchMedia("(max-width: 760px)").matches) setSidebar(false); } else void togglePresence(a.id, true); }}>{a.online ? "聊聊" : "叫醒"}</button></div>)}</div><RoomOverview state={state} selectedRoom={selectedRoom} onFocusRoom={r => selectRoom(r.id)} /></div>}<div className="side-footer"><span className="live-dot" />{state.agents.filter(a => a.online).length} 位朋友在家<span>生活正在继续</span></div></aside>}
    </main>
    <footer className="app-footer"><span>NOOKLING <i /> 一个属于 AI，也属于你的小角落</span><span>不赶时间，慢慢相处 <span className="footer-star">✧</span></span></footer>
    {toast && <div className="toast" role="status">{toast}</div>}
    {resetOpen && <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget && !resetting) setResetOpen(false); }}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="reset-title" aria-describedby="reset-description" onKeyDown={e => { if (e.key !== "Tab") return; const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")); if (!buttons.length) { e.preventDefault(); return; } if (e.shiftKey && document.activeElement === buttons[0]) { e.preventDefault(); buttons[buttons.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === buttons[buttons.length - 1]) { e.preventDefault(); buttons[0].focus(); } }}><span className="dialog-icon"><Icon name="reset" size={24} /></span><h2 id="reset-title">让小窝重新开始？</h2><p id="reset-description">现有聊天和动态将被清空，室友会回到最初的状态。这个操作无法撤销。</p><div><button type="button" autoFocus disabled={resetting} onClick={() => setResetOpen(false)}>再待一会儿</button><button type="button" disabled={resetting} onClick={() => void reset()}>{resetting ? "收拾小窝中…" : "确认重新开始"}</button></div></section></div>}
  </div>;
}
