"use client";

import type { Agent, AgentId, RoomId, WorldState } from "@/lib/types";
import Avatar from "./Avatar";

/* ---------- 等距场景参数 ---------- */
const HW = 150; // 地板半宽
const HH = 78; // 地板半深
const WH = 26; // 墙高
const OX = 460; // 场景原点
const OY = 130;
const SPRITE_H = 104;

const SPRITES: Record<AgentId, { src: string; aspect: number }> = {
  qwen: { src: "/characters/qwen.png", aspect: 330 / 300 },
  deepseek: { src: "/characters/deepseek.png", aspect: 170 / 300 },
};

const FLOOR: Record<RoomId, { base: string; alt: string }> = {
  "qwen-bedroom": { base: "#5b4436", alt: "#684e3e" },
  "deepseek-bedroom": { base: "#524033", alt: "#5e493a" },
  study: { base: "#57473a", alt: "#634f40" },
  living: { base: "#5f4a3a", alt: "#6b5342" },
  playroom: { base: "#59424a", alt: "#654b54" },
  kitchen: { base: "#4f5044", alt: "#5a5b4c" },
  storage: { base: "#464a52", alt: "#51565f" },
};

/** 固定星空，避免 SSR / 客户端渲染出不同的随机点 */
const STARS = Array.from({ length: 54 }, (_, i) => ({
  x: (i * 173 + 41) % 920,
  y: (i * 97 + 23) % 580,
  r: 0.6 + (i % 3) * 0.5,
  o: 0.1 + (i % 5) * 0.08,
}));

function pos(grid: [number, number]) {
  const [c, r] = grid;
  return { x: OX + (c - r) * HW, y: OY + (c + r) * HH };
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

export default function RoomMap({
  state,
  onMention,
}: {
  state: WorldState;
  onMention: (ids: AgentId[]) => void;
}) {
  const online = state.agents.filter((a) => a.online);

  return (
    <section className="panel min-h-0 flex-1 overflow-hidden">
      <div className="panel-title">
        <span>🌙 全景</span>
        <span className="ml-auto text-[10px] font-normal text-warm-100/30">
          深夜的小屋 · 灯还亮着
        </span>
      </div>

      {/* 宽屏：等距 HD-2D 场景 */}
      <div className="relative hidden min-h-0 flex-1 sm:block">
        <IsoScene state={state} online={online} onMention={onMention} />
      </div>

      {/* 窄屏：2 列卡片，读起来比缩小的等距场景清楚 */}
      <div className="relative min-h-0 flex-1 sm:hidden">
        <RoomCards state={state} online={online} onMention={onMention} />
      </div>

      <div className="px-3 pb-2 text-[10px] text-warm-100/25">
        点一盏亮着的房间，就能把里面的人 @ 出来
      </div>
    </section>
  );
}

/* ---------- 等距场景 ---------- */
function IsoScene({
  state,
  online,
  onMention,
}: {
  state: WorldState;
  online: Agent[];
  onMention: (ids: AgentId[]) => void;
}) {
  // 远的先画、近的后画，保证遮挡关系
  const rooms = [...state.rooms].sort(
    (a, b) =>
      a.grid[0] + a.grid[1] - (b.grid[0] + b.grid[1]) || a.grid[0] - b.grid[0],
  );

  return (
    <svg
      viewBox="0 0 920 540"
      className="absolute inset-0 h-full w-full"
      aria-label="小屋等距全景"
    >
      <defs>
        {(Object.keys(FLOOR) as RoomId[]).map((id) => (
          <pattern
            key={id}
            id={`floor-${id}`}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <rect width="16" height="16" fill={FLOOR[id].base} />
            <rect width="8" height="8" fill={FLOOR[id].alt} />
            <rect x="8" y="8" width="8" height="8" fill={FLOOR[id].alt} />
          </pattern>
        ))}
        <radialGradient id="lamp">
          <stop offset="0%" stopColor="#ffcf8a" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#ffb26b" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffb26b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vignette" cx="50%" cy="45%" r="72%">
          <stop offset="55%" stopColor="#0b0d12" stopOpacity="0" />
          <stop offset="100%" stopColor="#07080c" stopOpacity="0.85" />
        </radialGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d1017" />
          <stop offset="60%" stopColor="#0b0d12" />
          <stop offset="100%" stopColor="#08090d" />
        </linearGradient>
      </defs>

      <rect width="920" height="540" fill="url(#sky)" />
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffe9c7" opacity={s.o} />
      ))}

      {rooms.map((room) => (
        <RoomTile
          key={room.id}
          roomId={room.id}
          name={room.name}
          grid={room.grid}
          props={room.props}
          people={online.filter((a) => a.roomId === room.id)}
          onMention={onMention}
        />
      ))}

      <rect
        width="920"
        height="540"
        fill="url(#vignette)"
        pointerEvents="none"
      />
    </svg>
  );
}

function RoomTile({
  roomId,
  name,
  grid,
  props,
  people,
  onMention,
}: {
  roomId: RoomId;
  name: string;
  grid: [number, number];
  props: string[];
  people: Agent[];
  onMention: (ids: AgentId[]) => void;
}) {
  const { x, y } = pos(grid);
  const occupied = people.length > 0;
  const lead = people[0];
  const sprite = lead ? SPRITES[lead.id] : null;
  const w = sprite ? SPRITE_H * sprite.aspect : 0;
  const accent = lead?.color ?? "#ffd9a0";
  const floor = FLOOR[roomId];

  const click = () => {
    if (occupied) onMention(people.map((p) => p.id));
  };

  return (
    <g
      className={`iso-room ${occupied ? "cursor-pointer" : ""}`}
      onClick={click}
      role={occupied ? "button" : undefined}
      aria-label={occupied ? `${name}，${people.map((p) => p.name).join("、")}` : name}
    >
      {/* 背面两面墙 */}
      <polygon
        points={`${x},${y - HH} ${x + HW},${y} ${x + HW},${y - WH} ${x},${y - HH - WH}`}
        fill={shade(floor.base, 0.62)}
        stroke="#150f14"
        strokeWidth="2"
      />
      <polygon
        points={`${x},${y - HH} ${x - HW},${y} ${x - HW},${y - WH} ${x},${y - HH - WH}`}
        fill={shade(floor.base, 0.5)}
        stroke="#150f14"
        strokeWidth="2"
      />
      {/* 右墙上的小窗：沿墙的方向 t=0.18~0.42，竖直高 18 */}
      <polygon
        points={`${x + HW * 0.18},${y - HH * 0.82} ${x + HW * 0.42},${y - HH * 0.58} ${x + HW * 0.42},${y - HH * 0.58 - 18} ${x + HW * 0.18},${y - HH * 0.82 - 18}`}
        fill={occupied ? "#ffd79a" : "#1b2333"}
        opacity={occupied ? 0.7 : 0.85}
      />

      {/* 地板 */}
      <polygon
        points={`${x},${y - HH} ${x + HW},${y} ${x},${y + HH} ${x - HW},${y}`}
        fill={`url(#floor-${roomId})`}
        stroke="#150f14"
        strokeWidth="2.5"
      />

      {/* 暖光 */}
      {occupied && (
        <ellipse cx={x} cy={y} rx={HW * 0.92} ry={HH * 1.02} fill="url(#lamp)" />
      )}

      {/* 家具 */}
      {props.slice(0, 2).map((p, i) => (
        <text
          key={i}
          x={x + (i === 0 ? -HW * 0.52 : HW * 0.5)}
          y={y + (i === 0 ? HH * 0.42 : HH * 0.1)}
          fontSize="17"
          textAnchor="middle"
          opacity="0.75"
        >
          {p}
        </text>
      ))}

      {/* 角色的影子 + 立绘 */}
      {lead && sprite && (
        <>
          <ellipse
            cx={x}
            cy={y + 20}
            rx={Math.max(20, w * 0.32)}
            ry={9}
            fill="#000"
            opacity="0.45"
          />
          <g
            className="iso-sprite"
            style={{ animationDelay: `${(grid[0] * 2 + grid[1]) * 0.35}s` }}
          >
            <image
              href={sprite.src}
              x={x - w / 2}
              y={y + 20 - SPRITE_H}
              width={w}
              height={SPRITE_H}
              style={{ imageRendering: "auto" }}
            />
          </g>
          <text
            x={x}
            y={y + 44}
            fontSize="10"
            textAnchor="middle"
            fill={accent}
            fillOpacity="0.9"
            stroke="#0b0d12"
            strokeWidth="2.5"
            paintOrder="stroke"
          >
            {lead.name}
          </text>
        </>
      )}

      {/* 房间名（放在地板前缘，避免压住立绘） */}
      <text
        x={x}
        y={y + HH * 0.8}
        fontSize="11.5"
        textAnchor="middle"
        fill={occupied ? "#ffe6c2" : "#ffd9a0"}
        fillOpacity={occupied ? 0.85 : 0.3}
        stroke="#0b0d12"
        strokeWidth="2.5"
        paintOrder="stroke"
      >
        {name}
      </text>
    </g>
  );
}

/* ---------- 窄屏卡片（沿用原来的 2 列布局） ---------- */
function RoomCards({
  state,
  online,
  onMention,
}: {
  state: WorldState;
  online: Agent[];
  onMention: (ids: AgentId[]) => void;
}) {
  return (
    <div className="room-grid absolute inset-0 gap-1.5 overflow-y-auto p-2.5">
      {state.rooms.map((room) => {
        const people = online.filter((a) => a.roomId === room.id);
        const occupied = people.length > 0;
        const accent = people[0]?.color ?? "#ffd9a0";
        return (
          <button
            key={room.id}
            type="button"
            onClick={() => occupied && onMention(people.map((p) => p.id))}
            style={{
              gridColumn: room.grid[0] + 1,
              gridRow: room.grid[1] + 1,
              borderColor: occupied ? `${accent}44` : undefined,
            }}
            className={`group relative min-h-0 overflow-hidden rounded-xl border p-2 text-left transition ${
              occupied
                ? "bg-night-600/70 hover:bg-night-600"
                : "border-white/[0.05] bg-night-800/40 hover:bg-night-800/70"
            }`}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: occupied
                  ? `radial-gradient(130% 100% at 50% 115%, ${accent}26, transparent 68%)`
                  : "radial-gradient(120% 90% at 50% 115%, rgba(255,178,122,0.05), transparent 70%)",
              }}
            />
            <div className="relative flex items-start justify-between gap-1">
              <span
                className={`truncate text-[10.5px] ${
                  occupied ? "text-warm-100/70" : "text-warm-100/30"
                }`}
              >
                {room.name}
              </span>
              <span className="shrink-0 text-[11px] opacity-50">
                {room.props.join("")}
              </span>
            </div>
            <div className="relative mt-1.5 flex flex-col gap-1">
              {people.map((p) => (
                <div key={p.id} className="flex min-w-0 items-center gap-1.5">
                  <Avatar agent={p} size={19} />
                  <span className="truncate text-[10.5px]" style={{ color: p.color }}>
                    {p.name}
                  </span>
                </div>
              ))}
              {!occupied && (
                <span className="text-[10px] text-white/15 group-hover:text-white/25">
                  空着
                </span>
              )}
            </div>
            {occupied && (
              <div className="absolute inset-x-2 bottom-1.5 truncate text-[9px] text-warm-100/30">
                {people[0].doing}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
