import { NextResponse } from "next/server";
import { handleUserMessage, triggerImpulse } from "@/lib/chat";
import { ensureLoop } from "@/lib/simulation";
import type { AgentId } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const VALID: AgentId[] = ["qwen", "deepseek"];

export async function POST(req: Request) {
  ensureLoop();
  let body: { mode?: string; text?: string; mentions?: string[] } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体必须是 JSON" }, { status: 400 });
  }

  try {
    if (body.mode === "impulse") {
      const result = await triggerImpulse();
      return NextResponse.json({ ok: true, ...result });
    }

    const text = (body.text ?? "").trim();
    if (!text) {
      return NextResponse.json({ error: "说点什么吧" }, { status: 400 });
    }
    const mentions = (body.mentions ?? []).filter((m): m is AgentId =>
      VALID.includes(m as AgentId),
    );

    const result = await handleUserMessage(text.slice(0, 500), mentions);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[nookling] 群聊处理失败", err);
    return NextResponse.json({ error: "屋里卡了一下，再试一次" }, { status: 500 });
  }
}
