"use client";

import { useEffect, useRef, useState } from "react";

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

const CONNECT_RADIUS = 260;

export default function ConstellationLayer() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const nodesRef = useRef<Node[]>([]);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<[Node, Node][]>([]);
  const [chips, setChips] = useState<Chip[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    const x = e.clientX;
    const y = e.clientY;
    const fact = FACTS[Math.floor(Math.random() * FACTS.length)];
    const newNode: Node = { x, y, color: fact.color };

    const newEdges: [Node, Node][] = [];
    nodesRef.current.forEach((n) => {
      if (Math.hypot(n.x - x, n.y - y) < CONNECT_RADIUS) newEdges.push([n, newNode]);
    });

    nodesRef.current = [...nodesRef.current, newNode];
    setEdges((prev) => [...prev, ...newEdges]);
    setNodes(nodesRef.current);

    const id = idRef.current++;
    setChips((prev) => [...prev, { id, x, y, fact }]);
    setTimeout(() => {
      setChips((prev) => prev.filter((c) => c.id !== id));
    }, 2200);
  }

  function reset() {
    nodesRef.current = [];
    setNodes([]);
    setEdges([]);
    setChips([]);
  }

  return (
    <div className="fixed inset-0 z-0 cursor-crosshair" onClick={handleClick}>
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${size.w} ${size.h}`}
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
          style={{ left: c.x, top: c.y - 14, background: "rgba(20,20,24,0.92)", borderColor: "var(--surface-border)" }}
        >
          <span style={{ color: c.fact.color, fontWeight: 500 }}>{c.fact.tag}</span> &middot;{" "}
          <span style={{ color: "#d8d8de" }}>{c.fact.text}</span>
        </div>
      ))}

      <div
        className="pointer-events-auto fixed right-5 top-6 flex flex-col items-end gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[11px]" style={{ color: "var(--muted)" }}>
          click the empty space →
        </p>
        {nodes.length > 0 && (
          <button
            onClick={reset}
            className="rounded-full border px-3 py-1 text-[11px]"
            style={{ background: "var(--surface)", borderColor: "var(--surface-border)" }}
          >
            reset
          </button>
        )}
      </div>
    </div>
  );
}
