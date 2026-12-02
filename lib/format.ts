/**
 * 小屋用固定的展示时区：SSR 和浏览器必须算出同一个字符串，否则 React 会报
 * hydration mismatch（服务端在 UTC、浏览器在东八区时最容易踩到）。
 * 想换时区改这里一处即可，服务端和客户端会一起变。
 */
export const NOOK_TZ = "Asia/Shanghai";

type Parts = Record<string, string>;

function tzParts(ts: number, opts: Intl.DateTimeFormatOptions): Parts {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: NOOK_TZ, ...opts });
  const out: Parts = {};
  for (const part of fmt.formatToParts(ts)) {
    if (part.type !== "literal") out[part.type] = part.value;
  }
  return out;
}

/** 某个时刻在 NOOK_TZ 相对 UTC 的偏移（毫秒） */
function tzOffsetMs(ts: number): number {
  const p = tzParts(ts, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return asUtc - ts;
}

/** 把 NOOK_TZ 的墙上时间换算成时间戳（不依赖运行机器的时区） */
export function zonedTimeToTs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  // 跨夏令时的极端情况再校一次
  const first = guess - tzOffsetMs(guess);
  return guess - tzOffsetMs(first);
}

export function tzYear(ts: number): number {
  return Number(tzParts(ts, { year: "numeric" }).year);
}

/** 窝时间格式化，例如 11/07 03:34 AM */
export function formatClock(ts: number): string {
  const p = tzParts(ts, {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${Number(p.month)}/${p.day} ${p.hour}:${p.minute} ${p.dayPeriod ?? ""}`.trim();
}

/** 11月7日 23:12 */
export function formatFeedTime(ts: number): string {
  const p = tzParts(ts, {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return `${Number(p.month)}月${Number(p.day)}日 ${Number(p.hour)}:${p.minute}`;
}

/** 群聊里的短时间 23:03 */
export function formatShortTime(ts: number): string {
  const p = tzParts(ts, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${p.hour}:${p.minute}`;
}
