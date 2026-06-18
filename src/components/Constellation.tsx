"use client";

import { useRef, useState } from "react";
import { IconMicrophone2 } from "@tabler/icons-react";

type Fact = { tag: string; text: string; color: string };

const FACTS: Fact[] = [
  { tag: "music", text: "currently on a Fela Kuti + afrobeat kick", color: "var(--amber)" },
  { tag: "history", text: "reading about the Silk Road trade networks", color: "var(--indigo)" },
  { tag: "current affairs", text: "tracking the EU AI Act rollout", color: "var(--coral)" },
  { tag: "production", text: "mixed a podcast intro at 2am last week", color: "var(--indigo)" },
  { tag: "music", text: "this week: Anoushka Shankar on repeat", color: "var(--amber)" },
  { tag: "history", text: "mild obsession with Cold War-era space race", color: "var(--indigo)" },
  { tag: "production", text: "cut 40 minutes of audio down to 8", color: "var(--coral)" },
  { tag: "current affairs", text: "doom-scrolling election coverage again", color: "var(--amber)" },
];

type Node = { x: number; y: number; color: string };
type Chip = { id: number; x: number; y: number; fact: Fact };

const CONNECT_RADIUS = 220;
const VBOX_W = 680;
const VBOX_H = 380;

export default function Constellation() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<[Node, Node][]>([]);
  const [chips, setChips] = useState<Chip[]>([]);
  const idRef = useRef(0);

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const x = (px / rect.width) * VBOX_W;
    const y = (py / rect.height) * VBOX_H;

    const fact = FACTS[Math.floor(Math.random() * FACTS.length)];
    const newNode: Node = { x, y, color: fact.color };

    const newEdges: [Node, Node][] = [];
    nodes.forEach((n) => {
      const d = Math.hypot(n.x - newNode.x, n.y - newNode.y);
      if (d < CONNECT_RADIUS) newEdges.push([n, newNode]);
    });

    setEdges((prev) => [...prev, ...newEdges]);
    setNodes((prev) => [...prev, newNode]);

    const id = idRef.current++;
    setChips((prev) => [...prev, { id, x: px, y: py, fact }]);
    setTimeout(() => {
      setChips((prev) => prev.filter((c) => c.id !== id));
    }, 2200);
  }

  function reset() {
    setNodes([]);
    setEdges([]);
    setChips([]);
  }

  return (
    <section className="py-14">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          click around — build a map of me
        </p>
        <button
          onClick={reset}
          className="rounded-full border px-3 py-1 text-[11px]"
          style={{ background: "var(--surface)", borderColor: "var(--surface-border)" }}
        >
          reset
        </button>
      </div>

      <div
        ref={stageRef}
        onClick={handleClick}
        className="relative h-80 w-full cursor-crosshair overflow-hidden rounded-3xl border"
        style={{ background: "rgba(255,255,255,0.02)", borderColor: "var(--surface-border)" }}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 ${VBOX_W} ${VBOX_H}`}
          preserveAspectRatio="none"
        >
          {edges.map(([a, b], i) => (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth={0.7}
            />
          ))}
          {nodes.map((n, i) => (
            <circle key={i} cx={n.x} cy={n.y} r={5} fill={n.color} />
          ))}
        </svg>

        {chips.map((c) => (
          <div
            key={c.id}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px]"
            style={{
              left: c.x,
              top: c.y - 14,
              background: "rgba(20,20,24,0.92)",
              borderColor: "var(--surface-border)",
            }}
          >
            <span style={{ color: c.fact.color, fontWeight: 500 }}>{c.fact.tag}</span>{" "}
            &middot; <span style={{ color: "#d8d8de" }}>{c.fact.text}</span>
          </div>
        ))}

        {nodes.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <IconMicrophone2 size={28} className="opacity-20" />
          </div>
        )}
      </div>
    </section>
  );
}
