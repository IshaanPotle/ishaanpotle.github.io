/**
 * Everything the table says in words. Edit text and links here, not in the 3D code.
 *
 * Only facts the owner has given or that are public on their profiles. See
 * docs/HANDOFF.md before adding claims, numbers or employer names.
 */
export type WorkId = "food" | "laundering" | "mlx" | "air" | "tweets" | "incoming" | "podcast" | "music" | "tanpura" | "geopolitics" | "education" | "docs";

export type Work = {
  id: WorkId;
  name: string; // shown while hovering
  kind: string;
  title: string;
  body: string;
  link?: { href: string; label: string };
  world?: boolean; // true if the tiles rebuild into a world for it (see src/table/worlds.ts)
};

export const intro = {
  name: "Ishaan Potle",
  line: "I build with machine learning and C++, and follow the world’s arguments far too closely.",
  hint: "Pick things up. Throw them. Click one to see what it is.",
};

export const work: Work[] = [
  {
    id: "food", name: "The cargo ship", kind: "Project", world: true,
    title: "Where will food stop moving?",
    body: "A food supply chain analyzer. It pulls together climate, economic and geopolitical data, then uses LSTM and ARIMA models to predict disruptions.",
    link: { href: "https://github.com/IshaanPotle/Global-Food-Supply-Chain-Resilience-Analyzer", label: "See the code" },
  },
  {
    id: "laundering", name: "Some suspicious coins", kind: "Project", world: true,
    title: "Following dirty money",
    body: "Graph neural networks that look for money laundering in cryptocurrency transactions, by learning how the payments connect.",
    link: { href: "https://github.com/IshaanPotle/Graph-Neural-Network-AML-Detection-Engine", label: "See the code" },
  },
  {
    id: "mlx", name: "A chip, recently repaired", kind: "Open source, C++", world: true,
    title: "A crash fixed in Apple’s MLX",
    body: "Slicing past the end of an array while also picking rows by index could return garbage, or crash the process. My merged fix keeps the bounds in check.",
    link: { href: "https://github.com/ml-explore/mlx/pull/4513", label: "Read the pull request" },
  },
  {
    id: "air", name: "Smog over Mumbai, and a paper about it", kind: "Paper, IEEE 2023", world: true,
    title: "Forecasting Mumbai’s air",
    body: "Ensemble Learning with Hybrid Modelling for Multivariate AQI, PM2.5, and PM10 Forecasting in Mumbai.",
    link: { href: "https://ieeexplore.ieee.org/abstract/document/10346745", label: "Read on IEEE Xplore" },
  },
  {
    id: "tweets", name: "A paper about disaster tweets", kind: "Paper, IEEE 2023", world: true,
    title: "Which tweets are real emergencies?",
    body: "Enhancing Disaster Tweet Classification with Ensemble Models and Multiple Embeddings.",
    link: { href: "https://ieeexplore.ieee.org/abstract/document/10353510", label: "Read on IEEE Xplore" },
  },
  { id: "incoming", name: "Something in the fog", kind: "Paper", title: "Incoming", body: "A third paper is on its way." },
  {
    id: "podcast", name: "A microphone", kind: "Podcast", world: true,
    title: "Ready Set Do Podcast",
    body: "A year of growth, strategy and analytics. I also produced audio at university, and I’ll listen to almost any podcast.",
  },
  {
    id: "music", name: "A record", kind: "Always playing", world: true,
    title: "One playlist, many languages",
    body: "Hindi, Marathi, Telugu, Tamil, Malayalam, English, Russian, Pahadi, bhajans, and plenty more.",
  },
  {
    id: "geopolitics", name: "Delhi, and the threads I follow", kind: "Always on", world: true,
    title: "Following the world",
    body: "Indian politics first, then everywhere else. I follow it constantly, mostly on X.",
  },
  {
    id: "education", name: "Stony Brook, where the gold thread from Mumbai ends", kind: "Education", world: true,
    title: "Mumbai to Stony Brook",
    body: "MS in Data Science at Stony Brook University, 2024 to 2026, where I was the Data Science senator in the Graduate Student Organization. Before that, a B.Tech in Computer Engineering at NMIMS, Mumbai. Our capstone came second at Saavishkar 2024.",
  },
  {
    id: "docs", name: "A tin of film", kind: "Watching", world: true,
    title: "Documentaries",
    body: "I love documentaries. Ask me for a recommendation.",
  },
  {
    id: "tanpura", name: "A tanpura. Pluck it.", kind: "Sound on",
    title: "Sa",
    body: "I trained briefly as a Hindustani classical singer. The tanpura holds the note you keep coming back to.",
  },
];
