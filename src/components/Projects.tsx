import { IconRobot, IconChartDots, IconTerminal2 } from "@tabler/icons-react";

const projects = [
  {
    title: "agent evals",
    sub: "applied ML",
    color: "var(--indigo)",
    glow: "rgba(127,135,255,0.4)",
    rotate: -4,
    radius: "46% 54% 52% 48%/50% 45% 55% 50%",
    Icon: IconRobot,
  },
  {
    title: "fraud model",
    sub: "data science",
    color: "var(--coral)",
    glow: "rgba(255,107,107,0.4)",
    rotate: 3,
    radius: "54% 46% 48% 52%/45% 50% 50% 55%",
    Icon: IconChartDots,
  },
  {
    title: "dev tool",
    sub: "SDE",
    color: "var(--amber)",
    glow: "rgba(255,210,63,0.35)",
    rotate: -2,
    radius: "48% 52% 55% 45%/52% 48% 50% 50%",
    Icon: IconTerminal2,
  },
];

export default function Projects() {
  return (
    <section id="work" className="py-14">
      <p className="-rotate-1 mb-4 inline-block text-sm" style={{ color: "var(--amber)" }}>
        things i&apos;ve shipped
      </p>
      <div className="flex flex-wrap gap-6">
        {projects.map(({ title, sub, color, glow, rotate, radius, Icon }) => (
          <div key={title} className="w-28 text-center">
            <div
              className="mx-auto mb-2 flex h-24 w-24 items-center justify-center"
              style={{
                background: color,
                borderRadius: radius,
                transform: `rotate(${rotate}deg)`,
                boxShadow: `0 0 24px ${glow}`,
              }}
            >
              <Icon size={28} color="#0a0a0c" />
            </div>
            <p className="text-xs font-medium">{title}</p>
            <p className="text-[10px]" style={{ color: "var(--muted)" }}>
              {sub}
            </p>
          </div>
        ))}
        <div className="w-28 text-center">
          <div
            className="mx-auto mb-2 flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed"
            style={{ borderColor: "#44444a" }}
          >
            <span className="text-[11px]" style={{ color: "var(--muted)" }}>
              + more
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
