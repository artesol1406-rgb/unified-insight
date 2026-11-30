import { useLang } from "@/lib/i18n";

interface Props {
  source: string;
  observer?: string;
  issues?: string[];
}

export function CanonicalSignature({ source, observer, issues = [] }: Props) {
  const { t } = useLang();
  return (
    <section className="rounded-2xl border border-accent-cyan/25 bg-card/60 p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[10px] uppercase tracking-[0.3em] text-accent-cyan">
          {t("Complete canonical Δ signature", "Firma canónica Δ completa")}
        </h3>
        <span className="font-mono text-[9px] uppercase tracking-widest text-muted">Ξ · Token3 / Token4</span>
      </div>
      {observer && (
        <p className="text-xs leading-relaxed text-muted">
          <span className="text-accent-gold">{t("Observer frame", "Marco del observador")} [H]:</span> {observer}
        </p>
      )}
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-background/70 p-4 font-mono text-[10px] leading-relaxed text-foreground/80">{source}</pre>
      {issues.length > 0 && (
        <p className="text-[10px] leading-relaxed text-accent-gold/80">
          {t(`The linter normalized ${issues.length} formal issue(s) in the generated signature.`, `El linter normalizó ${issues.length} observación(es) formal(es) en la firma generada.`)}
        </p>
      )}
    </section>
  );
}
