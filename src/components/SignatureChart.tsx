import { DIMS, type Vec } from "@/lib/amalgam/engine";

interface Props {
  vec: Vec;
  size?: number;
  color?: string;
}

export function SignatureChart({ vec, size = 320, color = "var(--color-accent-gold)" }: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.34;
  const n = DIMS.length;
  const ang = (i: number) => (i / n) * Math.PI * 2 - Math.PI / 2;
  const pt = (i: number, v: number) => {
    const a = ang(i);
    return `${cx + Math.cos(a) * r * v},${cy + Math.sin(a) * r * v}`;
  };
  const poly = DIMS.map((d, i) => pt(i, vec[d])).join(" ");
  const ring = (f: number) => DIMS.map((_, j) => pt(j, f)).join(" ");

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto" role="img" aria-label="13-dimensional Delta crystal of tension">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={ring(f)} fill="none" stroke="var(--color-border)" strokeWidth="0.6" />
      ))}
      {DIMS.map((d, i) => (
        <line
          key={d}
          x1={cx} y1={cy}
          x2={cx + Math.cos(ang(i)) * r}
          y2={cy + Math.sin(ang(i)) * r}
          stroke="var(--color-border)"
          strokeWidth="0.55"
        />
      ))}
      <polygon points={poly} fill={color} fillOpacity="0.12" stroke={color} strokeWidth="1.5" />
      <polygon points={poly} fill="none" stroke="var(--color-accent-cyan)" strokeWidth="0.5" opacity="0.4" transform="translate(-1.2,0)" />
      <polygon points={poly} fill="none" stroke="var(--color-accent-magenta)" strokeWidth="0.5" opacity="0.4" transform="translate(1.2,0)" />
      {DIMS.map((d, i) => (
        <text
          key={d}
          x={cx + Math.cos(ang(i)) * (r + 17)}
          y={cy + Math.sin(ang(i)) * (r + 17)}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={vec[d] > 0.45 ? color : "var(--color-muted)"}
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          {d}
        </text>
      ))}
      <g fill="var(--color-muted)" opacity="0.35" fontSize="7" fontFamily="JetBrains Mono, monospace">
        <text x="12" y="16">R/S</text>
        <text x={size - 12} y="16" textAnchor="end">A/S</text>
        <text x="12" y={size - 10}>R/D</text>
        <text x={size - 12} y={size - 10} textAnchor="end">A/D</text>
      </g>
      <circle cx={cx} cy={cy} r="2.2" fill="var(--color-accent-gold)" opacity="0.65" />
    </svg>
  );
}
