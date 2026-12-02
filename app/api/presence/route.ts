import { NextResponse } from "next/server";
import { setPresence } from "@/lib/simulation";
import type { AgentId } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const VALID: AgentId[] = ["qwen", "deepseek"];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    agentId?: string;
    online?: boolean;
  };
  if (!body.agentId || !VALID.includes(body.agentId as AgentId)) {
    return NextResponse.json({ error: "未知角色" }, { status: 400 });
  }
  try {
    const agent = await setPresence(body.agentId as AgentId, Boolean(body.online));
    if (!agent) return NextResponse.json({ error: "角色不存在" }, { status: 404 });
    return NextResponse.json({ ok: true, agent });
  } catch (err) {
    console.error("[nookling] 切换在线状态失败", err);
    return NextResponse.json({ error: "没改成，稍后再试" }, { status: 500 });
  }
}
