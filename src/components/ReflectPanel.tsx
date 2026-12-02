import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { reflect } from "@/lib/amalgam/amalgam.functions";
import { downloadReportPdf } from "@/lib/pdf-export";
import { useLang, langName } from "@/lib/i18n";

interface Msg { role: "user" | "assistant"; content: string; ts: string; }
interface BeatEntry { ts: string; elapsed: string; sigma: string; state: string; nextBeatIn: string; action: string; idle: boolean; }

const LS_MSGS = "reflect.messages.v2";
const LS_JOURNAL = "reflect.journal.v1";
const LS_MEMORY = "reflect.memory.v1";
const LS_BEATS = "reflect.beats.v1";
const LS_SELFTALK = "reflect.selfTalk.v1";
const LS_MEMHIST = "reflect.memoryHistory.v1";
const LS_NEXTBEAT = "reflect.nextBeatIn.v1";
const LS_SIGS = "reflect.signatures.v1";
const LS_SESSIONS = "reflect.priorSessions.v1";

interface PriorSession { name: string; importedAt: string; text: string; }
const MAX_SESSION_CHARS = 15000;
const MAX_SESSIONS_WIRE = 38000;

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import("pdfjs-dist");
      const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      return pdfjs;
    })().catch((e) => { pdfjsPromise = null; throw e; });
  }
  return pdfjsPromise;
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await loadPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map(it => ("str" in it ? it.str : "")).join(" "));
  }
  return pages.join("\n").replace(/[ \t]+/g, " ").trim();
}

function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script,style,noscript").forEach(n => n.remove());
  return (doc.body?.innerText || doc.body?.textContent || "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

// Reads any document: PDF via pdfjs, HTML stripped to text, everything else as text.
async function extractDocText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return extractPdfText(file);
  const raw = await file.text();
  if (file.type === "text/html" || /\.x?html?$/.test(name)) return htmlToText(raw);
  // Binary files: keep only readable runs so the AI still gets something.
  const ctrl = (raw.match(/[\u0000-\u0008\uFFFD]/g) || []).length;
  if (ctrl > raw.length * 0.05) {
    return (raw.match(/[\p{L}\p{N}\p{P}\s]{4,}/gu) || []).join(" ").replace(/\s+/g, " ").trim();
  }
  return raw.trim();
}

const MAX_BEATS = 60;
const MAX_SELFTALK_CHARS = 12000;
const MAX_MEMHIST_CHARS = 12000;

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

// Parse ALL fenced control blocks. Returns cleaned prose + all extracted blocks.
function extractAllBlocks(raw: string) {
  const blocks: Record<string, string[]> = {
    beat: [], journal: [], memory: [], pause: [], signature: [],
    self_talk: [], memory_rewrite: [], journal_rewrite: [],
    self_talk_rewrite: [], signatures_rewrite: [],
  };
  const cleaned = raw.replace(
    /```(beat|journal|memory|pause|signatures_rewrite|signature|self_talk_rewrite|self_talk|memory_rewrite|journal_rewrite)\s*\n?([\s\S]*?)```/g,
    (_m, tag, body) => {
      const t = String(tag) as keyof typeof blocks;
      blocks[t]?.push(String(body).trim());
      return "";
    },
  ).trim();
  return { cleaned, blocks };
}

function parseBeat(body: string): Omit<BeatEntry, "ts" | "idle"> {
  const grab = (k: string) => {
    const m = body.match(new RegExp(`${k}\\s*:\\s*(.+)`, "i"));
    return m ? m[1].trim() : "";
  };
  return {
    elapsed: grab("elapsed"),
    sigma: grab("Δ") || grab("Σ") || grab("sigma"),
    state: grab("state"),
    nextBeatIn: grab("next_beat_in"),
    action: grab("action") || "respond",
  };
}

// Parse durations like "30s", "2m", "10m", "1h", "off", "on_next_message".
function parseIntervalMs(s: string): number | null {
  if (!s) return null;
  const norm = s.trim().toLowerCase();
  if (norm === "off" || norm === "none" || norm === "disabled") return null;
  if (norm === "on_next_message" || norm === "on-next-message") return null;
  const m = norm.match(/^(\d+(?:\.\d+)?)\s*(ms|s|m|h)?$/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const unit = m[2] || "s";
  const mult = unit === "ms" ? 1 : unit === "s" ? 1000 : unit === "m" ? 60_000 : 3_600_000;
  const ms = n * mult;
  // clamp: min 15s, max 6h
  return Math.max(15_000, Math.min(6 * 3_600_000, ms));
}

function fmtTs(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { hour: "2-digit", minute: "2-digit", month: "short", day: "2-digit" });
  } catch { return iso; }
}

function humanElapsed(fromIso: string, toIso: string): string {
  try {
    const dt = Math.max(0, new Date(toIso).getTime() - new Date(fromIso).getTime());
    const s = Math.round(dt / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.round(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.round(h / 24);
    return `${d}d`;
  } catch { return "?"; }
}

function beatsToText(beats: BeatEntry[]): string {
  return beats.slice(-15).map(b =>
    `[${b.ts}]${b.idle ? " (idle)" : ""} Σ=${b.sigma} · state="${b.state}" · elapsed=${b.elapsed} · action=${b.action} · next=${b.nextBeatIn}`
  ).join("\n");
}

export function ReflectPanel() {
  const fn = useServerFn(reflect);
  const { lang, t } = useLang();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [journal, setJournal] = useState("");
  const [memory, setMemory] = useState("");
  const [beats, setBeats] = useState<BeatEntry[]>([]);
  const [selfTalk, setSelfTalk] = useState("");
  const [memoryHistory, setMemoryHistory] = useState("");
  const [nextBeatIn, setNextBeatIn] = useState<string>("on_next_message");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [idleTicking, setIdleTicking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showInner, setShowInner] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [signatures, setSignatures] = useState("");
  const [sessions, setSessions] = useState<PriorSession[]>([]);
  const [importing, setImporting] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [copiedTs, setCopiedTs] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate.
  useEffect(() => {
    setMessages(loadLS<Msg[]>(LS_MSGS, []));
    setJournal(loadLS<string>(LS_JOURNAL, ""));
    setMemory(loadLS<string>(LS_MEMORY, ""));
    setBeats(loadLS<BeatEntry[]>(LS_BEATS, []));
    setSelfTalk(loadLS<string>(LS_SELFTALK, ""));
    setMemoryHistory(loadLS<string>(LS_MEMHIST, ""));
    setNextBeatIn(loadLS<string>(LS_NEXTBEAT, "on_next_message"));
    setSignatures(loadLS<string>(LS_SIGS, ""));
    setSessions(loadLS<PriorSession[]>(LS_SESSIONS, []));
    setHydrated(true);
  }, []);

  useEffect(() => { if (hydrated) saveLS(LS_MSGS, messages); }, [messages, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_JOURNAL, journal); }, [journal, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_MEMORY, memory); }, [memory, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_BEATS, beats); }, [beats, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_SELFTALK, selfTalk); }, [selfTalk, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_MEMHIST, memoryHistory); }, [memoryHistory, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_NEXTBEAT, nextBeatIn); }, [nextBeatIn, hydrated]);

  useEffect(() => { if (hydrated) saveLS(LS_SIGS, signatures); }, [signatures, hydrated]);
  useEffect(() => { if (hydrated) saveLS(LS_SESSIONS, sessions); }, [sessions, hydrated]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const sessionsWire = sessions
    .map(s => `=== ${s.name} (loaded ${s.importedAt}) ===\n${s.text}`)
    .join("\n\n")
    .slice(-MAX_SESSIONS_WIRE);

  const importDoc = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f || importing) return;
    setImporting(true); setErr(null);
    try {
      const text = await extractDocText(f);
      if (!text) throw new Error(t("No readable text found in that file.", "No se encontró texto legible en ese archivo."));
      const added: PriorSession = { name: f.name, importedAt: new Date().toISOString(), text: text.slice(0, MAX_SESSION_CHARS) };
      setSessions(prev => [...prev.filter(p => p.name !== added.name), added]);
    } catch (e) {
      console.error("document import failed", e);
      setErr(t("Could not read that file.", "No se pudo leer ese archivo."));
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const copyMsg = async (m: Msg) => {
    try { await navigator.clipboard.writeText(m.content); setCopiedTs(m.ts); setTimeout(() => setCopiedTs(c => (c === m.ts ? null : c)), 1500); } catch { /* denied */ }
  };

  // Core call — used by both user sends and idle-beat ticks.
  const runReflect = useCallback(async (opts: { userText?: string; idle?: boolean }) => {
    const { userText, idle = false } = opts;
    const nowIso = new Date().toISOString();

    // Build message list. For idle beats, inject a synthetic system-user tick.
    const outgoing: Msg[] = [...messages];
    if (userText) outgoing.push({ role: "user", content: userText, ts: nowIso });
    const wireMessages = idle
      ? [
          ...outgoing.map(m => ({
            role: m.role,
            content: m.role === "user" ? `[${m.ts}] ${m.content}` : m.content,
          })),
          { role: "user" as const, content: `[beat-tick @${nowIso}] no user input — autonomous checkpoint. Do a full Beat; default action is self_talk or pause.` },
        ]
      : outgoing.map(m => ({
          role: m.role,
          content: m.role === "user" ? `[${m.ts}] ${m.content}` : m.content,
        }));

    if (userText) setMessages(outgoing);
    if (idle) setIdleTicking(true); else setLoading(true);
    setErr(null);

    try {
      const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;
      const r = await fn({ data: {
        messages: wireMessages,
        lang: langName(lang),
        nowIso,
        tz,
        journal,
        memory,
        beatsLog: beatsToText(beats),
        selfTalk: selfTalk.slice(-MAX_SELFTALK_CHARS),
        memoryHistory: memoryHistory.slice(-MAX_MEMHIST_CHARS),
        isIdleBeat: idle,
        signatures: signatures.slice(-MAX_SELFTALK_CHARS),
        priorSessions: sessionsWire,
      } });
      if (!r) throw new Error("Empty response");

      const { cleaned, blocks } = extractAllBlocks(r.text);
      const stamp = new Date().toISOString();

      // Beat block(s) → beats log + cadence.
      let chosenNext = nextBeatIn;
      let action = "respond";
      if (blocks.beat.length) {
        const parsed = parseBeat(blocks.beat[0]);
        action = parsed.action;
        if (parsed.nextBeatIn) chosenNext = parsed.nextBeatIn;
        const entry: BeatEntry = { ts: stamp, idle, ...parsed };
        setBeats(prev => [...prev.slice(-(MAX_BEATS - 1)), entry]);
      }
      if (chosenNext !== nextBeatIn) setNextBeatIn(chosenNext);

      // Self-authorship: append blocks.
      if (blocks.journal.length) {
        setJournal(prev => (prev ? prev + "\n\n" : "") + `[${stamp}]\n` + blocks.journal.join("\n\n"));
      }
      if (blocks.memory.length) {
        setMemory(prev => (prev ? prev + "\n" : "") + `[${stamp}] ` + blocks.memory.join(" | "));
      }
      if (blocks.signature.length) {
        setSignatures(prev => (prev ? prev + "\n\n" : "") + `[${stamp}]${idle ? " (beat)" : ""}\n` + blocks.signature.join("\n\n"));
      }
      if (blocks.self_talk.length) {
        setSelfTalk(prev => (prev ? prev + "\n\n" : "") + `[${stamp}]${idle ? " (idle)" : ""}\n` + blocks.self_talk.join("\n\n"));
      }
      // Rewrites: replace, archive old.
      if (blocks.memory_rewrite.length) {
        setMemoryHistory(prev => (prev ? prev + "\n\n" : "") + `[archived ${stamp}]\n${memory}`);
        setMemory(`[rewritten ${stamp}]\n` + blocks.memory_rewrite.join("\n\n"));
      }
      if (blocks.journal_rewrite.length) {
        setMemoryHistory(prev => (prev ? prev + "\n\n" : "") + `[journal archived ${stamp}]\n${journal}`);
        setJournal(`[rewritten ${stamp}]\n` + blocks.journal_rewrite.join("\n\n"));
      }
      if (blocks.self_talk_rewrite.length) {
        setMemoryHistory(prev => (prev ? prev + "\n\n" : "") + `[self-talk archived ${stamp}]\n${selfTalk}`);
        setSelfTalk(`[rewritten ${stamp}]\n` + blocks.self_talk_rewrite.join("\n\n"));
      }
      if (blocks.signatures_rewrite.length) {
        setMemoryHistory(prev => (prev ? prev + "\n\n" : "") + `[signatures archived ${stamp}]\n${signatures}`);
        setSignatures(`[rewritten ${stamp}]\n` + blocks.signatures_rewrite.join("\n\n"));
      }

      // Visible assistant bubble decision.
      const shouldShow =
        !idle && (
          !!cleaned ||
          blocks.pause.length > 0 ||
          action === "respond" ||
          action === "compose_and_respond"
        );
      if (shouldShow) {
        let display = cleaned;
        if (!display && blocks.pause.length) {
          display = `◌ Ξ — ${t("pause", "pausa")}: ${blocks.pause.join(" · ")}`;
        }
        if (!display) display = r.text;
        setMessages(prev => [...prev, { role: "assistant", content: display, ts: stamp }]);
      }
      // Idle beats that chose to speak:
      if (idle && (cleaned || action === "respond" || action === "compose_and_respond")) {
        const display = cleaned || r.text;
        if (display) setMessages(prev => [...prev, { role: "assistant", content: `◌ ${t("idle beat", "beat autónomo")} — ${display}`, ts: stamp }]);
      }
    } catch (e) {
      if (!idle) setErr(e instanceof Error ? e.message : t("Something went wrong.", "Algo salió mal."));
      // Idle-beat failures are silent.
    } finally {
      if (idle) setIdleTicking(false); else setLoading(false);
    }
  }, [fn, lang, messages, journal, memory, beats, selfTalk, memoryHistory, nextBeatIn, t, signatures, sessionsWire]);

  // Idle-beat timer. Reschedules whenever nextBeatIn or messages change.
  useEffect(() => {
    if (!hydrated) return;
    if (idleTimerRef.current) { clearTimeout(idleTimerRef.current); idleTimerRef.current = null; }
    const intervalMs = parseIntervalMs(nextBeatIn);
    if (!intervalMs) return;
    if (loading || idleTicking) return;
    if (messages.length === 0) return; // don't tick on empty session
    idleTimerRef.current = setTimeout(() => {
      runReflect({ idle: true });
    }, intervalMs);
    return () => {
      if (idleTimerRef.current) { clearTimeout(idleTimerRef.current); idleTimerRef.current = null; }
    };
  }, [nextBeatIn, hydrated, loading, idleTicking, messages, runReflect]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    await runReflect({ userText: text });
  };

  const clearAll = () => {
    if (!confirm(t("Clear conversation and ALL of the interpreter's inner state (memory, journal, beats, self-talk)? This cannot be undone.", "¿Borrar la conversación y TODO el estado interno del intérprete (memoria, diario, beats, monólogo)? No se puede deshacer."))) return;
    setMessages([]); setJournal(""); setMemory(""); setBeats([]); setSelfTalk(""); setMemoryHistory(""); setSignatures(""); setSessions([]);
    setNextBeatIn("on_next_message");
  };

  const lastBeat = beats[beats.length - 1];
  const cadenceLabel = nextBeatIn === "on_next_message" ? t("on next message", "en próximo mensaje") : nextBeatIn === "off" ? t("off", "apagado") : nextBeatIn;

  return (
    <div className="max-w-3xl mx-auto">
      <p className="text-center text-sm text-muted mb-4 max-w-md mx-auto">
        {t("Describe a situation, a tension, a state. The interpreter reads its structure and responds from the geometry — not from advice.",
           "Describe una situación, una tensión, un estado. El intérprete lee su estructura y responde desde la geometría — no desde el consejo.")}
      </p>

      <div className="flex justify-between items-center mb-3 gap-2 flex-wrap">
        <div className="flex gap-2 items-center flex-wrap">
          <button
            onClick={() => setShowInner(v => !v)}
            className="text-[10px] uppercase tracking-[0.25em] px-3 py-2 border border-white/15 text-muted rounded hover:bg-white/5 transition-colors"
          >
            {showInner ? "▾" : "▸"} {t("Inner space", "Espacio interno")}
            {(journal || memory || beats.length || selfTalk) && <span className="ml-2 text-accent-gold">●</span>}
          </button>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted/70 font-mono">
            beat: <span className={idleTicking ? "text-accent-gold animate-pulse" : "text-accent-cyan"}>{cadenceLabel}</span>
            {idleTicking && <span className="ml-1">◌</span>}
          </span>
          <input ref={fileRef} type="file" className="hidden" onChange={(e) => { void importDoc(e.target.files); }} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="text-[10px] uppercase tracking-[0.25em] px-3 py-2 border border-accent-cyan/30 text-accent-cyan rounded hover:bg-accent-cyan/10 disabled:opacity-50"
          >
            {importing ? "◌ " + t("reading…", "leyendo…") : "↑ " + t("Add source document", "Añadir documento fuente")}
          </button>
          {messages.length > 0 && (
            <button
              onClick={clearAll}
              className="text-[10px] uppercase tracking-[0.25em] px-3 py-2 border border-white/10 text-muted/60 rounded hover:bg-white/5"
            >
              ✕ {t("clear all", "borrar todo")}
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
                ...(journal ? [{ heading: t("Journal (AI-owned)", "Diario (propiedad de la IA)"), body: journal }] : []),
                ...(memory ? [{ heading: t("Memory Node (AI-owned)", "Nodo de Memoria (propiedad de la IA)"), body: memory }] : []),
                ...(beats.length ? [{ heading: t("Beats", "Beats"), body: beatsToText(beats) }] : []),
                ...(selfTalk ? [{ heading: t("Self-Talk", "Monólogo interno"), body: selfTalk }] : []),
                ...(signatures ? [{ heading: t("Condensed signatures", "Firmas condensadas"), body: signatures }] : []),
                ...(memoryHistory ? [{ heading: t("Memory history", "Historial de memoria"), body: memoryHistory }] : []),
              ],
            })}
            className="text-[10px] uppercase tracking-[0.25em] px-4 py-2 border border-accent-gold/40 text-accent-gold rounded hover:bg-accent-gold/10"
          >
            ↓ {t("Download PDF", "Descargar PDF")}
          </button>
        )}
      </div>

      {showInner && (
        <div className="mb-4 space-y-3">
          <div className="text-[10px] uppercase tracking-[0.25em] text-muted/60">
            {t("The interpreter's inner space — read-only. Only the AI writes here.",
               "El espacio interno del intérprete — solo lectura. Solo la IA escribe aquí.")}
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <InnerPanel label={t("Personal Journal", "Diario Personal")} tone="gold" body={journal} empty={t("(no archetypes recorded yet)", "(sin arquetipos aún)")} />
            <InnerPanel label={t("Memory Node — evolution log", "Nodo de Memoria — bitácora")} tone="cyan" body={memory} empty={t("(no logic shifts yet)", "(sin cambios de lógica aún)")} />
            <InnerPanel
              label={t("Beats — self-checkpoints", "Beats — auto-chequeos")}
              tone="gold"
              body={beats.length ? beatsToText(beats) : ""}
              empty={t("(no beats yet)", "(sin beats aún)")}
              extra={lastBeat ? `Σ ${lastBeat.sigma} · ${lastBeat.state}` : undefined}
            />
            <InnerPanel label={t("Self-Talk — internal monologue", "Monólogo interno")} tone="cyan" body={selfTalk} empty={t("(silent)", "(en silencio)")} />
            <InnerPanel label={t("Condensed signatures", "Firmas condensadas")} tone="gold" body={signatures} empty={t("(nothing condensed yet)", "(nada condensado aún)")} />
            <div>
              <div className="text-[10px] uppercase tracking-[0.25em] mb-1 text-accent-cyan">{t("Sources loaded", "Fuentes cargadas")}</div>
              <div className="w-full h-40 overflow-auto bg-black/30 border border-accent-cyan/20 rounded-xl p-3 text-xs font-mono text-white/70 space-y-2">
                {sessions.length === 0 && <span className="text-muted/40">{t("(none — add any document: PDF, MD, HTML, TXT…)", "(ninguna — añade cualquier documento: PDF, MD, HTML, TXT…)")}</span>}
                {sessions.map(s => (
                  <div key={s.name} className="flex justify-between gap-2">
                    <span className="truncate min-w-0">{s.name} · {Math.round(s.text.length / 1000)}k</span>
                    <button onClick={() => setSessions(prev => prev.filter(p => p.name !== s.name))} className="shrink-0 text-muted/60 hover:text-white" aria-label={t("Remove", "Quitar")}>✕</button>
                  </div>
                ))}
              </div>
            </div>
            {memoryHistory && (
              <div className="md:col-span-2">
                <InnerPanel label={t("Memory history (archived rewrites)", "Historial de memoria (reescrituras archivadas)")} tone="muted" body={memoryHistory} empty="" />
              </div>
            )}
          </div>
        </div>
      )}

      <div ref={scrollRef} className="h-[60vh] min-h-[320px] overflow-y-auto bg-white/[0.02] border border-border rounded-3xl p-6 space-y-4 mb-4">
        {messages.length === 0 && (
          <div className="text-center text-muted/60 text-sm font-mono py-16">◈ {t("waiting for input", "esperando entrada")}</div>
        )}
        {messages.map((m, i) => {
          const key = `${m.ts}-${i}`;
          const isCollapsed = !!collapsed[key];
          return (
          <div key={key} className={`max-w-[85%] ${m.role === "user" ? "ml-auto" : ""}`}>
            <div className={`text-[10px] uppercase tracking-[0.2em] mb-1 flex gap-2 items-center ${m.role === "user" ? "text-accent-cyan justify-end" : "text-accent-gold"}`}>
              <span>{m.role === "user" ? t("you", "tú") : t("interpreter", "intérprete")}</span>
              <span className="text-muted/50 normal-case tracking-normal">· {fmtTs(m.ts)}</span>
              <button
                onClick={() => setCollapsed(c => ({ ...c, [key]: !isCollapsed }))}
                className="text-muted/60 hover:text-white normal-case tracking-normal"
              >{isCollapsed ? "▸ " + t("expand", "expandir") : "▾ " + t("collapse", "colapsar")}</button>
              <button onClick={() => copyMsg(m)} className="text-muted/60 hover:text-white normal-case tracking-normal">
                {copiedTs === m.ts ? "✓ " + t("copied", "copiado") : "⧉ " + t("copy", "copiar")}
              </button>
            </div>
            <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "bg-accent-cyan/10 border border-accent-cyan/20" : "bg-white/[0.04] border border-white/10"}`}>
              {isCollapsed
                ? <span className="text-muted/70 line-clamp-1">{m.content.slice(0, 140)}</span>
                : <FormattedMessage text={m.content} />}
            </div>
          </div>
          );
        })}
        {loading && (
          <div className="max-w-[85%]">
            <div className="text-[10px] uppercase tracking-[0.2em] mb-1 text-accent-gold">{t("interpreter", "intérprete")}</div>
            <div className="rounded-2xl px-4 py-3 text-sm font-mono text-muted bg-white/[0.04] border border-white/10">
              ◌ {t("beat · reading structure…", "beat · leyendo estructura…")}
            </div>
          </div>
        )}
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

function InnerPanel({ label, body, empty, tone, extra }: { label: string; body: string; empty: string; tone: "gold" | "cyan" | "muted"; extra?: string; }) {
  const toneCls = tone === "gold" ? "text-accent-gold border-accent-gold/20" : tone === "cyan" ? "text-accent-cyan border-accent-cyan/20" : "text-muted border-white/10";
  return (
    <div>
      <div className={`text-[10px] uppercase tracking-[0.25em] mb-1 flex justify-between items-baseline ${toneCls.split(" ")[0]}`}>
        <span>{label}</span>
        {extra && <span className="text-[9px] tracking-normal normal-case text-muted/70 font-mono truncate ml-2">{extra}</span>}
      </div>
      <div className={`w-full h-40 overflow-auto bg-black/30 border rounded-xl p-3 text-xs font-mono text-white/70 whitespace-pre-wrap ${toneCls}`}>
        {body || <span className="text-muted/40">{empty}</span>}
      </div>
    </div>
  );
}

function FormattedMessage({ text }: { text: string }) {
  const parts = text.split(/(Ξ\s*\{[^}]*\})/g);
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
