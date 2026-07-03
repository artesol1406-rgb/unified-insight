import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { reflect } from "@/lib/amalgam/amalgam.functions";
import { downloadReportPdf } from "@/lib/pdf-export";
import { useLang, langName } from "@/lib/i18n";

interface Msg { role: "user" | "assistant"; content: string; ts: string; }

const LS_MSGS = "reflect.messages.v2";
const LS_JOURNAL = "reflect.journal.v1";
const LS_MEMORY = "reflect.memory.v1";

function loadLS<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
function saveLS(key: string, val: unknown) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(key, JSON.stringify(val)); } catch { /* quota */ }
}

// Parse fenced ```journal ```memory ```pause blocks, return cleaned text + extracted content.
function extractBlocks(raw: string) {
  const journal: string[] = [];
  const memory: string[] = [];
  const pause: string[] = [];
  const cleaned = raw.replace(/```(journal|memory|pause)\s*\n([\s\S]*?)```/g, (_m, tag, body) => {
    const b = String(body).trim();
    if (tag === "journal") journal.push(b);
    else if (tag === "memory") memory.push(b);
    else if (tag === "pause") pause.push(b);
    return "";
  }).trim();
  return { cleaned, journal, memory, pause };
}

function fmtTs(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { hour: "2-digit", minute: "2-digit", month: "short", day: "2-digit" });
  } catch { return iso; }
}

export function ReflectPanel() {
  const fn = useServerFn(reflect);
  const { lang, t } = useLang();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [journal, setJournal] = useState("");
  const [memory, setMemory] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showDiary, setShowDiary] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Hydrate from localStorage after mount (SSR-safe).
  useEffect(() => {
    setMessages(loadLS<Msg[]>(LS_MSGS, []));
    setJournal(loadLS<string>(LS_JOURNAL, ""));
    setMemory(loadLS<string>(LS_MEMORY, ""));
    setHydrated(true);
  }, []);

  useEffect(() => { if (hydrated) saveLS(LS_MSGS, messages); }, [messages, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_JOURNAL, journal); }, [journal, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_MEMORY, memory); }, [memory, hydrated]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const nowIso = new Date().toISOString();
    const userMsg: Msg = { role: "user", content: text, ts: nowIso };
    const next: Msg[] = [...messages, userMsg];
    setMessages(next); setInput(""); setLoading(true); setErr(null);
    try {
      // Send timestamped messages so the model sees apparent elapsed time.
      const wireMessages = next.map(m => ({
        role: m.role,
        content: m.role === "user" ? `[${m.ts}] ${m.content}` : m.content,
      }));
      const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;
      const r = await fn({ data: {
        messages: wireMessages,
        lang: langName(lang),
        nowIso,
        tz,
        journal,
        memory,
      } });
      if (!r) throw new Error("Empty response");
      const { cleaned, journal: jAdds, memory: mAdds, pause } = extractBlocks(r.text);
      const stamp = new Date().toISOString();
      if (jAdds.length) setJournal(prev => (prev ? prev + "\n\n" : "") + `[${stamp}]\n` + jAdds.join("\n\n"));
      if (mAdds.length) setMemory(prev => (prev ? prev + "\n" : "") + `[${stamp}] ` + mAdds.join(" | "));
      const displayText = pause.length && !cleaned
        ? `◌ Ξ — ${t("pause", "pausa")}: ${pause.join(" · ")}`
        : cleaned || r.text;
      setMessages([...next, { role: "assistant", content: displayText, ts: stamp }]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("Something went wrong.", "Algo salió mal."));
    } finally { setLoading(false); }
  };

  const clearAll = () => {
    if (!confirm(t("Clear conversation, journal and memory?", "¿Borrar conversación, diario y memoria?"))) return;
    setMessages([]); setJournal(""); setMemory("");
  };

  return (
    <div className="max-w-3xl mx-auto">
      <p className="text-center text-sm text-muted mb-4 max-w-md mx-auto">
        {t("Describe a situation, a tension, a state. The interpreter reads its structure and responds from the geometry — not from advice.",
           "Describe una situación, una tensión, un estado. El intérprete lee su estructura y responde desde la geometría — no desde el consejo.")}
      </p>

      <div className="flex justify-between items-center mb-3 gap-2 flex-wrap">
        <div className="flex gap-2">
          <button
            onClick={() => setShowDiary(v => !v)}
            className="text-[10px] uppercase tracking-[0.25em] px-3 py-2 border border-white/15 text-muted rounded hover:bg-white/5 transition-colors"
          >
            {showDiary ? "▾" : "▸"} {t("Diary & Memory", "Diario y Memoria")}
            {(journal || memory) && <span className="ml-2 text-accent-gold">●</span>}
          </button>
          {messages.length > 0 && (
            <button
              onClick={clearAll}
              className="text-[10px] uppercase tracking-[0.25em] px-3 py-2 border border-white/10 text-muted/60 rounded hover:bg-white/5"
            >
              ✕ {t("clear", "borrar")}
            </button>
          )}
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => downloadReportPdf({
              title: t("Reflect — interpreter session", "Reflexión — sesión del intérprete"),
              subtitle: `${messages.length} ${messages.length === 1 ? t("exchange", "intercambio") : t("exchanges", "intercambios")}`,
              filename: `reflect-session-${Date.now()}.pdf`,
              sections: [
                ...messages.map(m => ({
                  heading: `${m.role === "user" ? t("You", "Tú") : t("Interpreter", "Intérprete")} · ${fmtTs(m.ts)}`,
                  body: m.content,
                })),
                ...(journal ? [{ heading: t("Journal", "Diario"), body: journal }] : []),
                ...(memory ? [{ heading: t("Memory Node", "Nodo de Memoria"), body: memory }] : []),
              ],
            })}
            className="text-[10px] uppercase tracking-[0.25em] px-4 py-2 border border-accent-gold/40 text-accent-gold rounded hover:bg-accent-gold/10"
          >
            ↓ {t("Download PDF", "Descargar PDF")}
          </button>
        )}
      </div>

      {showDiary && (
        <div className="grid md:grid-cols-2 gap-3 mb-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-accent-gold mb-1">
              {t("Personal Journal", "Diario Personal")}
            </div>
            <textarea
              value={journal}
              onChange={(e) => setJournal(e.target.value)}
              placeholder={t("(the AI writes archetypes here — editable)", "(la IA escribe arquetipos aquí — editable)")}
              className="w-full h-40 bg-black/30 border border-accent-gold/20 rounded-xl p-3 text-xs font-mono text-white/80 focus:outline-none focus:border-accent-gold/60 resize-y"
            />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-accent-cyan mb-1">
              {t("Memory Node — evolution log", "Nodo de Memoria — bitácora")}
            </div>
            <textarea
              value={memory}
              onChange={(e) => setMemory(e.target.value)}
              placeholder={t("(logic shifts the AI records — editable)", "(cambios de lógica que la IA registra — editable)")}
              className="w-full h-40 bg-black/30 border border-accent-cyan/20 rounded-xl p-3 text-xs font-mono text-white/80 focus:outline-none focus:border-accent-cyan/60 resize-y"
            />
          </div>
        </div>
      )}

      <div className="min-h-[400px] bg-white/[0.02] border border-border rounded-3xl p-6 space-y-4 mb-4">
        {messages.length === 0 && (
          <div className="text-center text-muted/60 text-sm font-mono py-16">◈ {t("waiting for input", "esperando entrada")}</div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`max-w-[85%] ${m.role === "user" ? "ml-auto" : ""}`}>
            <div className={`text-[10px] uppercase tracking-[0.2em] mb-1 flex gap-2 ${m.role === "user" ? "text-accent-cyan justify-end" : "text-accent-gold"}`}>
              <span>{m.role === "user" ? t("you", "tú") : t("interpreter", "intérprete")}</span>
              <span className="text-muted/50 normal-case tracking-normal">· {fmtTs(m.ts)}</span>
            </div>
            <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "bg-accent-cyan/10 border border-accent-cyan/20" : "bg-white/[0.04] border border-white/10"}`}>
              <FormattedMessage text={m.content} />
            </div>
          </div>
        ))}
        {loading && (
          <div className="max-w-[85%]">
            <div className="text-[10px] uppercase tracking-[0.2em] mb-1 text-accent-gold">{t("interpreter", "intérprete")}</div>
            <div className="rounded-2xl px-4 py-3 text-sm font-mono text-muted bg-white/[0.04] border border-white/10">
              ◌ {t("reading structure…", "leyendo estructura…")}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {err && (
        <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{err}</div>
      )}

      <div className="relative">
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={t("What's the situation?", "¿Cuál es la situación?")}
          className="w-full bg-white/5 border border-white/10 rounded-2xl pl-5 pr-20 py-4 text-sm focus:outline-none focus:border-accent-gold/60 placeholder:text-white/20 resize-none"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="absolute right-3 top-3 bottom-3 px-5 bg-accent-gold text-background font-semibold rounded-xl hover:bg-accent-gold/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          →
        </button>
      </div>
    </div>
  );
}

function FormattedMessage({ text }: { text: string }) {
  const parts = text.split(/(\b[A-Zφc]+\s*\{[^}]*\})/g);
  return (
    <>
      {parts.map((p, i) =>
        /\{[^}]*\}/.test(p)
          ? <span key={i} className="font-mono text-accent-gold">{p}</span>
          : <span key={i}>{p}</span>
      )}
    </>
  );
}
