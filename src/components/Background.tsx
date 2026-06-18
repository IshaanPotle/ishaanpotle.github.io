export default function Background() {
  return (
    <svg
      className="fixed inset-0 -z-10 h-full w-full opacity-90"
      preserveAspectRatio="none"
      viewBox="0 0 1440 2200"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="bg-coral" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff6b6b" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ff6b6b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bg-indigo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7f87ff" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#7f87ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bg-amber" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd23f" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffd23f" stopOpacity="0" />
        </radialGradient>
        <pattern id="bg-dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="#ffffff" opacity="0.05" />
        </pattern>
        <filter id="bg-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.035 0"
          />
        </filter>
      </defs>
      <rect width="1440" height="2200" fill="#0a0a0c" />
      <circle cx="220" cy="180" r="420" fill="url(#bg-coral)" />
      <circle cx="1180" cy="520" r="520" fill="url(#bg-indigo)" />
      <circle cx="640" cy="1300" r="480" fill="url(#bg-amber)" />
      <circle cx="1100" cy="1900" r="420" fill="url(#bg-indigo)" />
      <rect width="1440" height="2200" fill="url(#bg-dots)" />
      <rect width="1440" height="2200" filter="url(#bg-grain)" />
    </svg>
  );
}
