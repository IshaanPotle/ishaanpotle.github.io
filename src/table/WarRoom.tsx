"use client";

/** The page around the 3D table: name, labels, cards, and a plain list of everything. */
import { useEffect, useRef, useState } from "react";
import { intro, work, type WorkId } from "@/data/work";
import type { Experience } from "./experience";
import styles from "./war-room.module.css";

type Hover = { id: WorkId; x: number; y: number } | null;

export default function WarRoom() {
  const host = useRef<HTMLDivElement>(null);
  const table = useRef<Experience | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [selected, setSelected] = useState<WorkId | null>(null);
  const [hover, setHover] = useState<Hover>(null);
  const [list, setList] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stopped = false;
    (async () => {
      try {
        const { Experience } = await import("./experience");
        const font = getComputedStyle(el).getPropertyValue("--font-display").trim() || "serif";
        await document.fonts.load(`48px ${font}`).catch(() => undefined);
        if (stopped) return;
        const t = new Experience(el, { onReady: () => setState("ready"), onSelect: setSelected, onHover: setHover }, font);
        table.current = t;
        await t.start();
      } catch (e) {
        console.error(e);
        // No WebGL or no WebAssembly: everything is still readable in the list.
        if (!stopped) { setState("failed"); setList(true); }
      }
    })();
    return () => { stopped = true; table.current?.dispose(); table.current = null; };
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setList(false); table.current?.select(null); } };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const open = work.find((w) => w.id === selected);
  const named = hover && !open ? work.find((w) => w.id === hover.id) : null;

  return (
    <main className={styles.page} data-state={state}>
      <div ref={host} className={styles.stage} aria-hidden="true" />

      <header className={styles.intro} data-quiet={Boolean(open?.world)}>
        <h1>{intro.name}</h1>
        <p>{intro.line}</p>
      </header>

      <button className={styles.listButton} onClick={() => setList(!list)} aria-expanded={list} aria-controls="everything">
        {list ? "Back to the table" : "Just show me the list"}
      </button>

      {state === "loading" && <p className={styles.hint}>Setting the table</p>}
      {state === "ready" && !open && !list && <p className={styles.hint}>{intro.hint}</p>}
      {named && hover && <div className={styles.label} style={{ left: hover.x, top: hover.y }}>{named.name}</div>}

      {open && !list && (
        <article className={styles.card} data-world={Boolean(open.world)} key={open.id}>
          <p className={styles.kind}>{open.kind}</p>
          <h2>{open.title}</h2>
          <p>{open.body}</p>
          {open.link && <a href={open.link.href} target="_blank" rel="noopener noreferrer">{open.link.label}</a>}
          <button onClick={() => table.current?.select(null)}>{open.world ? "Back to the table" : "Put it back"}</button>
        </article>
      )}

      <section id="everything" className={styles.list} hidden={!list}>
        <ul>
          {work.map((w) => (
            <li key={w.id}>
              <p className={styles.kind}>{w.kind}</p>
              <h2>{w.title}</h2>
              <p>{w.body}</p>
              {w.link && <a href={w.link.href} target="_blank" rel="noopener noreferrer">{w.link.label}</a>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
