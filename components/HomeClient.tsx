"use client";

import { useCallback, useEffect, useState } from "react";
import ChatComposer from "@/components/ChatComposer";
import ChatPanel from "@/components/ChatPanel";
import FeedPanel from "@/components/FeedPanel";
import RoomMap from "@/components/RoomMap";
import RoomOverview from "@/components/RoomOverview";
import TopBar from "@/components/TopBar";
import type { AgentId, Room, WorldState } from "@/lib/types";

export default function HomeClient({ initialState }: { initialState: WorldState }) {
  const [state, setState] = useState<WorldState>(initialState);
  const [pending, setPending] = useState(false);
  const [mentions, setMentions] = useState<AgentId[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error("bad status");
      setState((await res.json()) as WorldState);
    } catch {
      /* 服务器刚好在重启，下一次轮询再补上 */
    }
  }, []);

  // 每 3 秒同步一次：别人的动态、窝时间、谁上线了
  useEffect(() => {
    const timer = window.setInterval(refresh, 3000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addMentions = (ids: AgentId[]) => {
    setMentions((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const send = async (text: string) => {
    const picked = mentions;
    setMentions([]);
    setPending(true);
    setState((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        {
          id: `tmp_${Date.now()}`,
          authorId: "user" as const,
          text,
          ts: prev.clock,
          mentions: picked,
        },
      ],
    }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mentions: picked }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) setToast(data.error ?? "这句话没送到，再试一次");
    } catch {
      setToast("网络好像断了，等会儿再试");
    }

    await refresh();
    setPending(false);
  };

  const impulse = async () => {
    setPending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "impulse" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        agent?: { name: string };
        error?: string;
      };
      if (data.agent) setToast(`${data.agent.name} 憋不住开口了`);
      else if (data.error) setToast(data.error);
    } catch {
      setToast("网络好像断了，等会儿再试");
    }
    await refresh();
    setPending(false);
  };

  const togglePresence = async (agentId: AgentId, online: boolean) => {
    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((a) => (a.id === agentId ? { ...a, online } : a)),
    }));
    try {
      await fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, online }),
      });
    } catch {
      setToast("没改成，等会儿再试");
    }
    await refresh();
  };

  const reset = async () => {
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (res.ok) {
        setState(((await res.json()) as { state: WorldState }).state);
        setMentions([]);
        setToast("屋子收拾干净了");
      }
    } catch {
      setToast("重置失败");
    }
  };

  const focusRoom = (room: Room) => {
    const people = state.agents.filter((a) => a.online && a.roomId === room.id);
    if (!people.length) {
      setToast(`${room.name}现在空着`);
      return;
    }
    addMentions(people.map((p) => p.id));
    setToast(`把 ${people.map((p) => p.name).join("、")} 叫过来了`);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopBar state={state} onTogglePresence={togglePresence} onReset={reset} />

      <main className="grid min-h-0 flex-1 gap-2.5 overflow-y-auto p-2.5 lg:grid-cols-[280px_minmax(0,1fr)] lg:overflow-hidden xl:grid-cols-[300px_minmax(0,1fr)_370px]">
        <div className="flex h-[68vh] min-h-0 flex-col gap-2.5 lg:h-auto">
          <RoomOverview state={state} onFocusRoom={focusRoom} />
          <ChatPanel state={state} pending={pending} />
        </div>

        <div className="flex h-[68vh] min-h-0 flex-col gap-2.5 lg:h-auto">
          <RoomMap state={state} onMention={addMentions} />
          <ChatComposer
            state={state}
            mentions={mentions}
            onMentionsChange={setMentions}
            onSend={send}
            onImpulse={impulse}
            pending={pending}
          />
        </div>

        <div className="flex h-[68vh] min-h-0 flex-col gap-2.5 lg:h-auto">
          <FeedPanel state={state} />
        </div>
      </main>

      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-warm-300/30 bg-night-700/95 px-3.5 py-1.5 text-[11px] text-warm-100 shadow-lamp">
          {toast}
        </div>
      )}
    </div>
  );
}
