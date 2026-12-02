import { NextResponse } from "next/server";
import { readState } from "@/lib/db";
import { ensureLoop } from "@/lib/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  ensureLoop();
  try {
    return NextResponse.json(readState(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[nookling] 读取状态失败", err);
    return NextResponse.json({ error: "读不到小屋的状态" }, { status: 500 });
  }
}
