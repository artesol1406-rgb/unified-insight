import { dimensionalJourney, type Vec } from "@/lib/amalgam/engine";
import { useLang } from "@/lib/i18n";

export function DimensionalReadout({ vec }: { vec: Vec }) {
  const { t } = useLang();
  const journey = dimensionalJourney(vec);
  const fixed = (value: number) => value.toFixed(2);
  const signed = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(3)}`;
  const cells = [
    { label: "13D", value: t("13 axes", "13 ejes"), detail: "Ξ Ω S R T E φe φc A F M V ∇" },
    { label: "7D", value: fixed(journey.d7.coherence), detail: t("6 dipoles + ∇", "6 dipolos + ∇") },
    { label: "3D", value: `${fixed(journey.d3.being)} · ${fixed(journey.d3.becoming)} · ${fixed(journey.d3.relation)}`, detail: t("Being · Becoming · Relation", "Ser · Devenir · Relación") },
    { label: "2D", value: `${fixed(journey.d2.static)} ↔ ${fixed(journey.d2.dynamic)}`, detail: t("Static ↔ Dynamic", "Estático ↔ Dinámico") },
    { label: "1D", value: signed(journey.d1), detail: t("event polarity", "polaridad del evento") },
  ];
  return (
    <div className="rounded-2xl border border-border bg-card/40 p-4">
      <div className="mb-3 text-[9px] uppercase tracking-[0.25em] text-muted">
        {t("Dimensional descent", "Descenso dimensional")}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {cells.map((cell, index) => (
          <div key={cell.label} className={index === 4 ? "col-span-2 rounded-lg border border-accent-gold/25 bg-accent-gold/5 p-2 sm:col-span-1" : "rounded-lg border border-border bg-background/40 p-2"}>
            <div className={`font-mono text-[10px] ${index === 4 ? "text-accent-gold" : "text-accent-cyan"}`}>{cell.label}</div>
            <div className="mt-1 break-words font-mono text-[10px] text-foreground/90">{cell.value}</div>
            <div className="mt-1 text-[8px] leading-snug text-muted">{cell.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
