import HomeClient from "@/components/HomeClient";
import { readState } from "@/lib/db";
import { ensureLoop } from "@/lib/simulation";

export const dynamic = "force-dynamic";

export default function Page() {
  // 首屏直接把屋子现在的样子渲染出来，再交给客户端每 3 秒同步
  ensureLoop();
  return <HomeClient initialState={readState()} />;
}
