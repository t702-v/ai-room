"use client";

import { useState } from "react";
import type { AgentId, Room, RoomId, WorldState } from "@/lib/types";
import Avatar from "./Avatar";

const SPRITES: Record<AgentId, string> = { qwen: "/characters/qwen.png", deepseek: "/characters/deepseek.png" };
const FLOORS: Record<RoomId, string> = { "qwen-bedroom": "#b19788", "deepseek-bedroom": "#9d929e", study: "#aa957f", living: "#b4a38b", playroom: "#929f98", kitchen: "#a9b1a6", storage: "#9b9d9c" };
const P = (x: number, y: number, z = 0) => [500 + (x - y) * 118, 130 + (x + y) * 60 - z];
const points = (...ps: number[][]) => ps.map(p => p.join(",")).join(" ");
const tone = (hex: string, factor: number) => "#" + (hex.match(/[a-f\d]{2}/gi) ?? []).map(n => Math.min(255, Math.round(parseInt(n, 16) * factor)).toString(16).padStart(2, "0")).join("");

function Box({ x, y, w, d, h, color, z = 0 }: { x: number; y: number; w: number; d: number; h: number; color: string; z?: number }) {
  return <g stroke="#253140" strokeOpacity=".16" strokeWidth=".7" strokeLinejoin="round">
    <polygon points={points(P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h))} fill={tone(color, .77)} />
    <polygon points={points(P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h))} fill={tone(color, .6)} />
    <polygon points={points(P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h))} fill={color} />
  </g>;
}

function Plant({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  const [px, py] = P(x, y);
  return <g transform={`translate(${px} ${py}) scale(${size})`}><ellipse cy="2" rx="14" ry="6" fill="#182c29" opacity=".2" /><path d="M-8 -11 L-6 3 Q0 8 6 3 L8 -11" fill="#bc8364" /><ellipse cy="-11" rx="8" ry="4" fill="#ddb28a" /><path d="M0 -10 V-37 M0 -20 Q-21 -39 -13 -43 Q1 -42 0 -24 M0 -17 Q21 -37 14 -40 Q1 -39 0 -20 M0 -27 Q-9 -51 1 -53 Q12 -48 0 -27" stroke="#466d56" strokeWidth="3" fill="#638b61" /></g>;
}

function Furniture({ room }: { room: Room }) {
  const [x, y] = room.grid;
  const b = (dx: number, dy: number, w: number, d: number, h: number, color: string, z = 0) => <Box x={x + dx} y={y + dy} w={w} d={d} h={h} color={color} z={z} />;
  if (room.owner) {
    const color = room.owner === "qwen" ? "#ad9cce" : "#83a6bb";
    return <>{b(.12, .15, .49, .65, 12, "#735b4d")}{b(.13, .16, .47, .61, 8, "#e9dfca", 12)}{b(.13, .38, .47, .4, 4, color, 20)}{b(.17, .2, .35, .14, 5, "#f8efdd", 20)}{b(.12, .13, .49, .045, 36, "#8f7866")}{b(.7, .16, .19, .2, 22, "#aa8662")}{b(.75, .21, .035, .035, 17, "#d5b680", 22)}{b(.7, .16, .14, .13, 10, "#f6dba4", 38)}{b(.76, .7, .15, .22, 48, "#c0ad94")}<Plant x={x + .83} y={y + .81} size={.5} /></>;
  }
  switch (room.id) {
    case "study": return <>{b(.12, .13, .75, .2, 48, "#826b52")}{[0, 1, 2, 3, 4, 5, 6].map(i => <Box key={i} x={x + .17 + i * .09} y={y + .18} w={.055} d={.1} h={14 + i % 3 * 3} z={48} color={["#b16f62", "#7c9b9d", "#cbb47c"][i % 3]} />)}{b(.17, .51, .65, .26, 25, "#a97e56")}{b(.36, .55, .28, .035, 23, "#34485b", 25)}{b(.38, .552, .24, .01, 17, "#7dabc1", 29)}{b(.38, .82, .25, .19, 14, "#7e938a")}<Plant x={x + .87} y={y + .46} size={.55} /></>;
    case "living": return <>{b(.12, .26, .67, .54, 1, "#bc9470")}{b(.12, .14, .63, .24, 17, "#86957b")}{b(.12, .13, .63, .065, 32, "#95a187")}{b(.12, .15, .07, .26, 24, "#9eab8e")}{b(.69, .15, .07, .26, 24, "#9eab8e")}{b(.24, .22, .14, .12, 8, "#d6b376", 17)}{b(.49, .22, .14, .12, 8, "#e5d6b1", 17)}{b(.29, .51, .36, .22, 13, "#b38c64")}{b(.41, .57, .07, .07, 5, "#e7dbba", 13)}<Plant x={x + .87} y={y + .25} size={.7} /></>;
    case "playroom": return <>{b(.16, .25, .67, .53, 1, "#758979")}{b(.13, .11, .69, .16, 16, "#8c7058")}{b(.24, .17, .46, .025, 39, "#283346", 16)}{b(.27, .175, .4, .008, 32, "#586b99", 20)}{b(.18, .65, .53, .22, 13, "#af9071")}{b(.18, .8, .53, .07, 21, "#c3a281")}{b(.76, .5, .15, .15, 11, "#ac796c")}<Plant x={x + .86} y={y + .28} size={.5} /></>;
    case "kitchen": return <>{b(.1, .12, .72, .24, 27, "#bdb8a5")}{b(.09, .11, .74, .26, 3, "#e7dfcb", 27)}{b(.18, .15, .2, .15, 1, "#555c5e", 30)}{b(.22, .18, .1, .09, 1, "#8d9790", 31)}{b(.56, .15, .2, .15, 1, "#555c5e", 30)}{b(.6, .19, .1, .08, 8, "#65777d", 31)}{b(.77, .44, .18, .23, 58, "#b7c6ca")}{b(.21, .63, .4, .23, 25, "#b2916c")}{b(.32, .68, .07, .07, 5, "#f1dfbd", 25)}</>;
    case "storage": return <>{b(.12, .13, .64, .17, 52, "#7c766c")}{b(.14, .17, .24, .17, 16, "#b29671", 20)}{b(.44, .17, .22, .17, 14, "#bea47e", 37)}{b(.23, .53, .25, .25, 23, "#b49a75")}{b(.23, .53, .25, .25, 2, "#cbb58f", 23)}{b(.5, .58, .2, .2, 17, "#bda583")}</>;
    default: return null;
  }
}

function Tree({ x, y, autumn = false, size = 1 }: { x: number; y: number; autumn?: boolean; size?: number }) {
  const [px, py] = P(x, y);
  return <g transform={`translate(${px} ${py}) scale(${size})`}><ellipse rx="26" ry="11" fill="#132522" opacity=".24" /><path d="M-4 0 L-3 -57 H4 L5 0Z" fill="#69533e" /><polygon points="0,-104 27,-84 25,-52 0,-37 -27,-57 -24,-86" fill={autumn ? "#a77b42" : "#416953"} /><polygon points="0,-104 1,-65 -27,-57 -24,-86" fill={autumn ? "#bf9355" : "#537e60"} /><polygon points="1,-65 27,-84 25,-52 0,-37" fill={autumn ? "#795e36" : "#305242"} /></g>;
}

export default function RoomMap({ state, onMention, selectedRoom, onSelectRoom, day }: { state: WorldState; onMention: (ids: AgentId[]) => void; selectedRoom: RoomId | null; onSelectRoom: (id: RoomId | null) => void; day: boolean }) {
  const [zoom, setZoom] = useState(1);
  const online = state.agents.filter(a => a.online);
  const selected = state.rooms.find(r => r.id === selectedRoom);
  const people = online.filter(a => a.roomId === selectedRoom);
  return <section className={`world-scene ${day ? "is-day" : ""}`} aria-label="小窝全景">
    <div className="scene-intro"><span className="eyebrow">A LITTLE WORLD, ALWAYS ALIVE</span><h1>日子慢慢，<br />小窝暖暖<span>。</span></h1><p>有人在发呆，有人在等你回来。</p><div className="scene-weather"><span>{day ? "☀" : "☾"}</span> {day ? "晴朗的午后" : "安静的夜晚"}<i /> 适合窝在家里</div></div>
    <div className="scene-canvas"><svg viewBox="0 0 1000 660" aria-labelledby="house-title house-description" className="house-svg">
      <title id="house-title">Qwen 和 DeepSeek 的小窝</title><desc id="house-description">带有七个房间、家具、露台和树木的等距小屋，点击房间可以查看室友和活动。</desc>
      <defs><pattern id="wood" width="34" height="17" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .508 -1 .508 500 130)"><path d="M0 0H34V17H0Z M17 0V17" fill="none" stroke="#594b42" strokeOpacity=".13" strokeWidth=".6" /></pattern><radialGradient id="room-light"><stop stopColor="#ffe4ab" stopOpacity=".35" /><stop offset="1" stopColor="#ffde9d" stopOpacity="0" /></radialGradient><filter id="island-shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="28" stdDeviation="20" floodColor="#060f20" floodOpacity=".3" /></filter></defs>
      <g transform={`translate(500 350) scale(${zoom}) translate(-500 -350)`} className="scene-zoom">
        <g filter="url(#island-shadow)"><Box x={-.48} y={-.48} w={3.96} d={3.96} h={14} z={-21} color="#647b61" /></g>
        {[[-.3, -.18], [1.2, -.32], [2.7, -.28], [3.28, .8], [-.3, 1.3], [-.28, 2.65]].map(([x, y], i) => <Tree key={i} x={x} y={y} autumn={i % 3 === 0} size={.65 + i % 2 * .18} />)}
        <Box x={0} y={0} w={3} d={3} h={7} z={-7} color="#b6b7aa" /><Box x={1} y={2} w={2} d={1} h={1} color="#a99a7e" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${P(1, 2 + i / 9).join(",")} L${P(3, 2 + i / 9).join(",")}`} stroke="#80745e" strokeWidth=".8" opacity=".45" />)}
        {[...state.rooms].sort((a, b) => a.grid[0] + a.grid[1] - b.grid[0] - b.grid[1] || a.grid[0] - b.grid[0]).map(room => {
          const [x, y] = room.grid;
          const residents = online.filter(a => a.roomId === room.id);
          const isSelected = room.id === selectedRoom;
          return <g key={room.id} className={`iso-room ${isSelected ? "selected" : ""}`} onClick={() => onSelectRoom(isSelected ? null : room.id)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelectRoom(isSelected ? null : room.id); } }} aria-label={`${room.name}，${residents.length ? residents.map(a => a.name).join("、") + "在这里" : "现在空着"}`} aria-pressed={isSelected}>
            <polygon points={points(P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1))} fill={isSelected ? "#d7bd91" : FLOORS[room.id]} /><polygon points={points(P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1))} fill="url(#wood)" />
            {y === 0 ? <Box x={x} y={y} w={1} d={.035} h={64} color="#c1c2ba" /> : <><Box x={x} y={y} w={.63} d={.035} h={64} color="#c1c2ba" /><Box x={x + .85} y={y} w={.15} d={.035} h={64} color="#c1c2ba" /><Box x={x + .63} y={y} w={.22} d={.035} h={17} z={47} color="#c1c2ba" /></>}
            {x === 0 ? <Box x={x} y={y} w={.035} d={1} h={64} color="#aaaeb1" /> : <><Box x={x} y={y} w={.035} d={.61} h={64} color="#aaaeb1" /><Box x={x} y={y + .83} w={.035} d={.17} h={64} color="#aaaeb1" /><Box x={x} y={y + .61} w={.035} d={.22} h={17} z={47} color="#aaaeb1" /></>}
            <polygon points={points(P(x + .25, y + .039, 24), P(x + .57, y + .039, 24), P(x + .57, y + .039, 52), P(x + .25, y + .039, 52))} fill={day ? "#d9e2d1" : "#e7d5ac"} stroke="#8c9292" strokeWidth="2" /><path d={`M${P(x + .41, y + .043, 24)} L${P(x + .41, y + .043, 52)}`} stroke="#b1b6af" strokeWidth="2" />
            {residents.length > 0 && <ellipse cx={P(x + .5, y + .5)[0]} cy={P(x + .5, y + .5)[1]} rx="92" ry="48" fill="url(#room-light)" />}<Furniture room={room} />
            {residents.map((a, i) => { const [px, py] = P(x + .62 + i * .17, y + .56); return <g key={a.id} className="resident" style={{ animationDelay: `${i * .6}s` }}><ellipse cx={px} cy={py} rx="16" ry="6" fill="#162630" opacity=".28" /><image href={SPRITES[a.id]} x={px - (a.id === "qwen" ? 35 : 22)} y={py - 67} width={a.id === "qwen" ? 72 : 42} height="70" preserveAspectRatio="xMidYMax meet" /><g transform={`translate(${px} ${py - 78})`}><rect x="-35" y="-11" width="70" height="19" rx="9" fill="#fcf6e9" /><circle cx="-24" cy="-2" r="2.5" fill="#77a17a" /><text x="5" y="1" textAnchor="middle" fill="#4b514e" fontSize="9">{a.name}</text></g></g>; })}
          </g>;
        })}
        {state.rooms.map(room => {
          const [x, y] = room.grid;
          const [px, py] = P(x + .49, y + .85);
          return <g key={room.id} aria-hidden="true" transform={`translate(${px} ${py})`} className="room-label" style={{ pointerEvents: "auto", cursor: "pointer" }} onClick={() => onSelectRoom(selectedRoom === room.id ? null : room.id)}><rect x="-49" y="-9" width="98" height="20" rx="10" fill={selectedRoom === room.id ? "#e7b96f" : "#f3eee2"} fillOpacity=".96" /><text textAnchor="middle" y="4" fontSize="10" fill="#575c55">{room.name}</text></g>;
        })}
        <Box x={.01} y={3} w={.99} d={.035} h={9} color="#c8c7bb" /><Box x={3} y={0} w={.035} d={3} h={9} color="#c8c7bb" />
        <Plant x={1.28} y={2.36} size={.8} /><Plant x={2.78} y={2.75} size={1} /><Box x={1.7} y={2.4} w={.58} d={.24} h={14} color="#b38c66" /><Box x={1.7} y={2.59} w={.58} d={.05} h={28} color="#bb9672" />
        <g transform={`translate(${P(2.25, 2.83).join(" ")})`}><text fill="#efe6d1" fontSize="12" textAnchor="middle">露 台 · 让时间慢下来</text></g>
        {[0, 1, 2].map(i => <Box key={i} x={.42} y={3.05 + i * .13} w={.26} d={.09} h={3} z={-5 - i * 2} color="#b7b9ac" />)}<Tree x={3.23} y={2.84} size={.87} /><Tree x={.53} y={3.23} size={.83} />
        {Array.from({ length: 15 }, (_, i) => { const [px, py] = P((i * .73) % 3.8 - .4, i % 2 ? 3.29 : -.33); return <circle key={i} cx={px} cy={py - 8 - i % 4 * 7} r="1.3" className="firefly" style={{ animationDelay: `${i * .4}s` }} fill="#f7d995" />; })}
      </g>
    </svg></div>
    <div className="scene-caption"><span className="live-dot" />小窝的每一刻，都在发生<small>点击房间，看看大家在做什么</small></div>
    <div className="view-controls"><button type="button" aria-label="缩小场景" onClick={() => setZoom(z => Math.max(.75, +(z - .1).toFixed(2)))} disabled={zoom <= .75}>−</button><button type="button" onClick={() => setZoom(1)} title="重置视角">{Math.round(zoom * 100)}%</button><button type="button" aria-label="放大场景" onClick={() => setZoom(z => Math.min(1.5, +(z + .1).toFixed(2)))} disabled={zoom >= 1.5}>＋</button></div>
    {selected && <div className="room-detail"><div className="room-detail-top"><span>{selected.props[0]}</span><div><small>你正在看</small><h2>{selected.name}</h2></div><button type="button" aria-label="关闭房间详情" onClick={() => onSelectRoom(null)}>×</button></div>{people.length ? people.map(a => <div className="room-person" key={a.id}><Avatar agent={a} size={34} /><div><strong>{a.name}</strong><p>{a.doing}</p></div><button type="button" onClick={() => onMention([a.id])}>聊聊 ↗</button></div>) : <p className="empty-room">这里暂时没有人，安静也很好。</p>}</div>}
  </section>;
}
