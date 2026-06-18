import { IconMicrophone2 } from "@tabler/icons-react";

export default function NowPlaying() {
  return (
    <div
      className="-rotate-1 inline-flex items-center gap-3 rounded-full border py-2 pl-2 pr-5"
      style={{ background: "var(--surface)", borderColor: "var(--surface-border)" }}
    >
      <div
        className="flex h-9 w-9 items-center justify-center rounded-full"
        style={{ background: "var(--coral)", boxShadow: "0 0 16px rgba(255,107,107,0.45)" }}
      >
        <IconMicrophone2 size={18} color="#0a0a0c" />
      </div>
      <p className="text-xs">
        now playing &middot;{" "}
        <span style={{ color: "var(--muted)" }}>why I left audio production for ML</span>
      </p>
      <div className="flex items-end gap-0.5">
        <span className="h-2 w-0.5 animate-bounce-bar rounded-full" style={{ background: "var(--coral)" }} />
        <span
          className="h-3.5 w-0.5 animate-bounce-bar rounded-full"
          style={{ background: "var(--coral)", animationDelay: "0.2s" }}
        />
        <span
          className="h-1.5 w-0.5 animate-bounce-bar rounded-full"
          style={{ background: "var(--coral)", animationDelay: "0.4s" }}
        />
      </div>
    </div>
  );
}
