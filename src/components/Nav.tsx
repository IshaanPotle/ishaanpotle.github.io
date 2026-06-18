const links = [
  { label: "about", color: "var(--amber)" },
  { label: "work", color: "var(--indigo)" },
  { label: "say hi", color: "var(--coral)" },
];

export default function Nav() {
  return (
    <nav className="flex items-center justify-between py-6">
      <span className="-rotate-2 text-lg font-medium">Ishaan Potle</span>
      <div className="flex gap-3">
        {links.map((link, i) => (
          <a
            key={link.label}
            href={`#${link.label.replace(" ", "-")}`}
            className="rounded-full px-4 py-1.5 text-xs text-[#0a0a0c]"
            style={{
              background: link.color,
              transform: `rotate(${i % 2 === 0 ? -3 : 2}deg)`,
            }}
          >
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
