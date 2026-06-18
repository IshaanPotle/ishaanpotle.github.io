const papers = [
  { tag: "PAPER 01", title: "Robustness in low-resource NLP", color: "#a7acff", rotate: -2, url: "#" },
  { tag: "PAPER 02", title: "Graph methods for fraud", color: "#ff9b9b", rotate: 2, url: "#" },
  { tag: "PAPER 03", title: "Applied eval benchmarks", color: "var(--amber)", rotate: -1, url: "#" },
];

export default function Publications() {
  return (
    <section className="py-14">
      <p className="rotate-1 mb-4 inline-block text-sm" style={{ color: "var(--amber)" }}>
        published proof i did the homework
      </p>
      <div className="flex flex-wrap gap-5">
        {papers.map(({ tag, title, color, rotate, url }) => (
          <a
            key={tag}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-44 border px-4 py-3.5 transition-transform hover:scale-105"
            style={{
              background: "var(--surface)",
              borderColor: "var(--surface-border)",
              clipPath:
                "polygon(8% 0%, 92% 0%, 100% 20%, 100% 80%, 92% 100%, 8% 100%, 0% 80%, 0% 20%)",
              transform: `rotate(${rotate}deg)`,
            }}
          >
            <p className="mb-1 text-[10px]" style={{ color }}>
              {tag}
            </p>
            <p className="text-xs font-medium leading-snug">{title}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
