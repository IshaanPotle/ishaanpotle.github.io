export default function Hero() {
  return (
    <section id="about" className="flex flex-col items-center gap-8 py-14 sm:flex-row">
      <div
        className="relative h-40 w-40 shrink-0 rounded-full animate-spin-slow"
        style={{
          background:
            "repeating-radial-gradient(circle, #1c1c20 0px, #1c1c20 4px, #0a0a0c 5px, #0a0a0c 9px)",
          boxShadow: "0 0 40px rgba(127,135,255,0.3)",
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{ background: "conic-gradient(from 0deg, rgba(255,255,255,0.22), transparent 50deg)" }}
        />
        <div
          className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
          style={{ background: "var(--amber)" }}
        >
          <div className="h-2 w-2 rounded-full bg-[#0a0a0c]" />
        </div>
      </div>

      <div>
        <p className="-rotate-2 inline-block text-xs" style={{ color: "#ffb3a8" }}>
          ★ currently spinning
        </p>
        <h1 className="mt-2 text-3xl font-medium leading-tight sm:text-4xl">
          Data scientist, <br /> builder, polymath
        </h1>
        <p className="mt-3 max-w-md text-sm" style={{ color: "var(--muted)" }}>
          Trained as a data scientist. Ships applied ML &amp; software. Spends
          off-hours producing audio, reading history, and tracking the news
          cycle a little too closely.
        </p>
      </div>
    </section>
  );
}
