import type { Room, RoomId, WorldState } from "@/lib/types";
import Avatar from "./Avatar";
export default function RoomOverview({ state, onFocusRoom, selectedRoom }: { state: WorldState; onFocusRoom: (room: Room) => void; selectedRoom: RoomId | null }) {
  return <section className="room-overview"><div className="section-heading"><h2>房间一览</h2><span>{state.rooms.length} 个小角落</span></div><div className="room-list">{state.rooms.map(r => { const people = state.agents.filter(a => a.online && a.roomId === r.id); return <button key={r.id} type="button" className={`room-row ${selectedRoom === r.id ? "active" : ""}`} onClick={() => onFocusRoom(r)}><span className="room-symbol">{r.props[0]}</span><span>{r.name}<small>{people.length ? people.map(a => a.name).join("、") + " 在这里" : "现在空着"}</small></span><span className="room-row-avatars">{people.map(a => <Avatar key={a.id} agent={a} size={26} />)}{!people.length && <span>↗</span>}</span></button>; })}</div></section>;
}
