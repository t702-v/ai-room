import type { Agent } from "@/lib/types";

export default function Avatar({
  agent,
  size = 26,
  dim = false,
}: {
  agent: Agent;
  size?: number;
  dim?: boolean;
}) {
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full border"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.52),
        lineHeight: 1,
        background: `${agent.color}1f`,
        borderColor: `${agent.color}55`,
        filter: dim ? "grayscale(1) opacity(0.45)" : undefined,
      }}
    >
      {agent.emoji}
    </span>
  );
}
