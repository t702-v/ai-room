import type { Agent, Room, WorldState } from "@/lib/types";
import Avatar from "./Avatar";

export default function RoomOverview({
  state,
  onFocusRoom,
}: {
  state: WorldState;
  onFocusRoom: (room: Room) => void;
}) {
  return (
    <section className="panel min-h-0 flex-[0.9]">
      <div className="panel-title">
        <span>🗺️ 小窝</span>
        <span className="ml-auto text-[10px] font-normal text-warm-100/30">
          {state.agents.filter((a) => a.online).length} 人在家
        </span>
      </div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2 pt-1.5">
        {state.rooms.map((room) => {
          const people = state.agents.filter((a) => a.online && a.roomId === room.id);
          return (
            <button
              key={room.id}
              type="button"
              onClick={() => onFocusRoom(room)}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/[0.04]"
            >
              <span className="w-4 text-center text-[12px] opacity-70">{room.props[0]}</span>
              <span
                className={`flex-1 truncate text-[11.5px] ${
                  people.length ? "text-warm-100/85" : "text-warm-100/35"
                }`}
              >
                {room.name}
              </span>
              <span className="flex items-center gap-1">
                {people.length ? (
                  people.map((p: Agent) => <Avatar key={p.id} agent={p} size={16} />)
                ) : (
                  <span className="text-[10px] text-white/20">空着</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
