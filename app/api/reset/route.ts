import { NextResponse } from "next/server";
import { resetState } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 把屋子恢复成初始状态（演示用） */
export async function POST() {
  try {
    return NextResponse.json({ ok: true, state: await resetState() });
  } catch (err) {
    console.error("[nookling] 重置失败", err);
    return NextResponse.json({ error: "重置失败，看一下服务端日志" }, { status: 500 });
  }
}
