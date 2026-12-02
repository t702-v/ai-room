import { NextResponse } from "next/server";
import { tickOnce } from "@/lib/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const url = new URL(req.url);
  const times = Math.min(3, Math.max(1, Number(url.searchParams.get("times") || 1)));
  try {
    const made = [];
    for (let i = 0; i < times; i += 1) {
      made.push(await tickOnce());
    }
    return NextResponse.json({ ok: true, made: made.filter(Boolean) });
  } catch (err) {
    console.error("[nookling] 手动 tick 失败", err);
    return NextResponse.json({ error: "推进失败，看一下服务端日志" }, { status: 500 });
  }
}
