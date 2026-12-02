import type { Agent } from "@/lib/types";
export default function Avatar({ agent, size = 26, dim = false }: { agent: Agent; size?: number; dim?: boolean }) {
  return <span aria-hidden="true" className="avatar" style={{ width: size, height: size, background: `${agent.color}20`, borderColor: `${agent.color}35`, filter: dim ? "grayscale(1) opacity(.45)" : undefined }}><img src={`/characters/${agent.id}.png`} alt="" width={size} height={size} style={{ objectFit: "contain", objectPosition: "center top", transform: `scale(${agent.id === "qwen" ? 1.15 : 1.05})` }} /></span>;
}
