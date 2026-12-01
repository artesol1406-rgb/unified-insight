export const DIMS = ['Ξ','Ω','S','R','T','E','φe','φc','A','F','M','V','∇'] as const;
export type Dim = typeof DIMS[number];
export type Vec = Record<Dim, number>;

export const DIM_GROUPS = {
  being: ['Ξ', 'Ω', 'S'],
  becoming: ['R', 'T', 'E', 'φe', 'φc'],
  relation: ['A', 'F', 'M', 'V', '∇'],
} as const;

export const DIM_DESC: Record<Dim, string> = {
  'Ξ':'Pause / measurable interval', 'Ω':'Indistinction / latent source', 'S':'System / container',
  'R':'Relation / living exchange', 'T':'Tension / measurable difference', 'E':'Expansion / lived flow',
  'φe':'Fractal expansion / exhale', 'φc':'Fractal contraction / inhale', 'A':'Action / event or process',
  'F':'Focus / concentrated energy', 'M':'Memory / living archive', 'V':'Voiding / active release',
  '∇':'Curvature / local fold',
};

export const DIM_DESC_ES: Record<Dim, string> = {
  'Ξ':'Pausa / intervalo medible', 'Ω':'Indistinción / fuente latente', 'S':'Sistema / contenedor',
  'R':'Relación / intercambio vivo', 'T':'Tensión / diferencia medible', 'E':'Expansión / flujo vivido',
  'φe':'Expansión fractal / exhalación', 'φc':'Contracción fractal / inhalación', 'A':'Acción / evento o proceso',
  'F':'Foco / energía concentrada', 'M':'Memoria / archivo vivo', 'V':'Vaciamiento / liberación activa',
  '∇':'Curvatura / pliegue local',
};

export const DOMAIN_NAME_ES: Record<string, string> = {
  physics: 'Física', music: 'Música', psychology: 'Psicología',
  narrative: 'Narrativa', biology: 'Biología', math: 'Matemáticas',
  philosophy: 'Filosofía', ecology: 'Ecología',
  religion: 'Religión', systems: 'Ingeniería de sistemas',
};

export function dimDesc(d: Dim, lang: 'en' | 'es' = 'en') {
  return (lang === 'es' ? DIM_DESC_ES : DIM_DESC)[d];
}

export function domainName(key: string, name: string, lang: 'en' | 'es' = 'en') {
  return lang === 'es' ? (DOMAIN_NAME_ES[key] ?? name) : name;
}

export interface Domain {
  name: string;
  icon: string;
  vocab: Partial<Record<Dim, string[]>>;
}

export const DOMAINS: Record<string, Domain> = {
  physics:   { name:'Physics',     icon:'⚛', vocab:{ 'Ξ':['quantum vacuum','equilibrium point','ground state'],'T':['tension','gradient','force field','entropy'],'R':['gravitational field','interaction','coupling'],'E':['expansion','kinetic energy','rising entropy'],'M':['inertia','mass','system history'],'V':['dissipation','radiation','energy loss'],'S':['symmetry','conservation','invariant law'],'A':['acceleration','momentum','work'],'F':['energy focus','resonance','coherence'],'φe':['expansive fractal','deterministic chaos'],'φc':['singularity','gravitational collapse'] } },
  music:     { name:'Music',       icon:'♪', vocab:{ 'Ξ':['silence','rest','fermata'],'T':['dissonance','harmonic tension','diminished chord'],'R':['counterpoint','harmony','consonance'],'E':['crescendo','modulation','thematic development'],'M':['recurring motif','leitmotif','main theme'],'V':['decrescendo','resolution','cadence'],'S':['formal structure','sonata form','tonality'],'A':['rhythm','tempo','pulse'],'F':['main melody','solo voice','timbral focus'],'φe':['improvisation','free variation'],'φc':['pedal tone','ostinato','loop'] } },
  psychology:{ name:'Psychology',  icon:'◉', vocab:{ 'Ξ':['reflective pause','full presence','mindfulness'],'T':['inner conflict','anxiety','cognitive dissonance'],'R':['bond','attachment','transference'],'E':['growth','openness','self-expansion'],'M':['implicit memory','trauma','personal history'],'V':['catharsis','letting go','grief'],'S':['ego structure','defense','cognitive schema'],'A':['behavior','impulse','agency'],'F':['attention','concentration','cognitive flow'],'φe':['divergent thinking','creativity'],'φc':['rumination','obsessive loop'] } },
  narrative: { name:'Narrative',   icon:'§', vocab:{ 'Ξ':['dramatic pause','ellipsis','frozen time'],'T':['conflict','antagonism','knot'],'R':['character relationship','alliance','love'],'E':['climax','revelation','world opening'],'M':['backstory','flashback','hero memory'],'V':['mentor death','loss','sacrifice'],'S':['narrative structure','character arc','plot'],'A':['action','decision','plot twist'],'F':['hero goal','call to adventure'],'φe':['open world','multiple endings'],'φc':['inevitable fate','tragedy'] } },
  biology:   { name:'Biology',     icon:'❋', vocab:{ 'Ξ':['homeostasis','resting state','latency'],'T':['inflammation','cell stress','alarm signal'],'R':['symbiosis','cell communication','neural network'],'E':['growth','differentiation','mitosis'],'M':['DNA','epigenetics','immune memory'],'V':['apoptosis','autophagy','programmed cell death'],'S':['organism','ecosystem','homeostatic regulation'],'A':['movement','metabolism','motor response'],'F':['specialization','ecological niche','selection'],'φe':['evolution','phylogenetic branching'],'φc':['extinction','ecological collapse'] } },
  math:      { name:'Mathematics', icon:'∑', vocab:{ 'Ξ':['zero','neutral element','fixed point'],'T':['derivative','gradient','discontinuity'],'R':['function','morphism','equivalence relation'],'E':['integral','divergent series','open space'],'M':['recursion','series','memory function'],'V':['limit to zero','empty set','kernel'],'S':['axiom','theorem','algebraic structure'],'A':['operator','transformation','mapping'],'F':['convergence','attractor point','optimum'],'φe':['fractal','non-integer dimension','chaos'],'φc':['singular point','function zero'] } },
  philosophy:{ name:'Philosophy',  icon:'◬', vocab:{ 'Ξ':['epoché','socratic silence','buddhist void'],'T':['dialectic','contradiction','aporia'],'R':['intersubjectivity','logos','I-Thou relation'],'E':['becoming','transcendence','openness to being'],'M':['collective memory','tradition','history of being'],'V':['nothingness','nihilism','ontological void'],'S':['philosophical system','category','principle'],'A':['praxis','will','free act'],'F':['truth','intellectual clarity','intuition'],'φe':['potential infinite','pure possibility'],'φc':['determinism','logical necessity'] } },
  ecology:   { name:'Ecology',     icon:'❀', vocab:{ 'Ξ':['ecological climax','balance','stable state'],'T':['competition','predation','environmental stress'],'R':['trophic web','symbiosis','interdependence'],'E':['ecological succession','colonization','dispersal'],'M':['seed bank','soil memory','cycle'],'V':['decomposition','nutrient recycling'],'S':['ecosystem','biome','biogeochemical cycle'],'A':['migration','energy flow','water cycle'],'F':['keystone species','fundamental niche'],'φe':['biodiversity','speciation'],'φc':['mass extinction','trophic collapse'] } },
  religion:  { name:'Religion',    icon:'☸', vocab:{ 'Ξ':['contemplative silence','sabbath','divine stillness','samadhi'],'T':['spiritual struggle','dark night of the soul','sin','temptation'],'R':['communion','covenant','sangha','agape'],'E':['revelation','ascension','enlightenment','grace'],'M':['scripture','tradition','liturgical memory','ancestral lineage'],'V':['kenosis','self-emptying','renunciation','dissolution in God'],'S':['doctrine','canon','dharma','sacred order'],'A':['ritual','pilgrimage','prayer','sacrament'],'F':['devotion','intention','sacred focus','mantra'],'φe':['mysticism','infinite divinity','apophatic theology'],'φc':['dogma','orthodoxy','fixed creed'] } },
  systems:   { name:'Systems Engineering', icon:'⚙', vocab:{ 'Ξ':['steady state','idle equilibrium','baseline'],'T':['load','bottleneck','constraint','failure mode'],'R':['interface','coupling','dependency graph','protocol'],'E':['scalability','throughput growth','capacity expansion'],'M':['logs','state store','persistence','audit trail'],'V':['decommission','garbage collection','graceful degradation'],'S':['architecture','control loop','requirements baseline'],'A':['actuator','pipeline','automation','workflow'],'F':['SLO','key metric','observability target'],'φe':['emergent behavior','distributed complexity','self-organization'],'φc':['cascade failure','deadlock','single point of failure'] } },
};

// Ω and ∇ complete the 2026.9.2 alphabet without flattening their domain-specific meaning.
const DELTA_VOCAB: Record<string, Record<'Ω' | '∇', string[]>> = {
  physics: { 'Ω':['latent quantum potential','unmanifested field'], '∇':['spacetime curvature','local field inflection'] },
  music: { 'Ω':['unheard musical potential','silence before the motif'], '∇':['melodic contour','harmonic turning point'] },
  psychology: { 'Ω':['unconscious potential','undifferentiated inner source'], '∇':['emotional inflection','edge of a defensive pattern'] },
  narrative: { 'Ω':['unwritten possibility','latent story world'], '∇':['plot inflection','turn of the narrative fold'] },
  biology: { 'Ω':['latent evolutionary potential','unexpressed genome'], '∇':['morphogenetic fold','phenotypic inflection'] },
  math: { 'Ω':['indeterminate source','unseparated potential'], '∇':['curvature','local gradient fold'] },
  philosophy: { 'Ω':['apeiron','unmanifested being'], '∇':['ontological inflection','fold of difference'] },
  ecology: { 'Ω':['latent ecological potential','unoccupied niche'], '∇':['ecotone','ecological threshold'] },
  religion: { 'Ω':['unmanifest divine','ineffable source'], '∇':['sacred turning','fold of revelation'] },
  systems: { 'Ω':['latent state space','uninstantiated capability'], '∇':['response curvature','architectural inflection point'] },
};

export function vocabularyFor(domainKey: string, dim: Dim): string[] {
  if (dim === 'Ω' || dim === '∇') return DELTA_VOCAB[domainKey]?.[dim] ?? DIM_DESC[dim].split(' / ');
  return DOMAINS[domainKey]?.vocab[dim] ?? [];
}

export function fisherRao(a: Vec, b: Vec): number {
  const eps = 1e-8;
  const sa = Object.values(a).reduce((x,y) => x+y, 0) + eps;
  const sb = Object.values(b).reduce((x,y) => x+y, 0) + eps;
  let dot = 0;
  DIMS.forEach(d => { dot += Math.sqrt((a[d]/sa) * (b[d]/sb)); });
  return Math.acos(Math.min(1, Math.max(-1, dot)));
}

export function fisherRaoDiagonal(vec: Vec): Vec {
  const out = {} as Vec;
  DIMS.forEach(d => {
    const v = Math.max(1e-6, Math.min(1 - 1e-6, vec[d]));
    out[d] = 1 / (v * (1 - v));
  });
  return out;
}

export function fisherFlowStep(vec: Vec, alpha = 0.05): Vec {
  const mean = DIMS.reduce((sum, d) => sum + vec[d], 0) / DIMS.length;
  const out = {} as Vec;
  DIMS.forEach(d => {
    const v = vec[d];
    out[d] = Math.max(0, Math.min(1, v - alpha * (v - mean) * v * (1 - v)));
  });
  return out;
}

function nestedTags(tags: string[]): string {
  return tags.reduceRight((inner, tag) => inner ? `${tag} { ${inner} }` : tag, '');
}

export function toSignature(vec: Vec): string {
  const dom = DIMS.filter(d => d !== 'Ξ' && vec[d] > 0.45).sort((a,b) => vec[b]-vec[a]).slice(0, 4);
  return nestedTags(['Ξ', ...dom]);
}

export type Sign = -1 | 0 | 1;
export type Signs = Record<string, Sign>;

export function signedSignature(vec: Vec, signs: Signs): string {
  const tag = (d: Dim) => {
    const s = signs[d] ?? 0;
    return s === 1 ? `${d}+` : s === -1 ? `${d}−` : d;
  };
  const dom = DIMS.filter(d => d !== 'Ξ' && vec[d] > 0.4).sort((a, b) => vec[b] - vec[a]).slice(0, 4);
  return nestedTags(['Ξ', ...dom.map(tag)]);
}

export function metastability(midVec: Vec): { tag: 'Ξ' | 'φ+' | 'φ−'; label: string } {
  const vals = DIMS.map(d => midVec[d]);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
  if (variance < 0.02) return { tag: 'Ξ', label: 'silent equilibrium' };
  if (midVec['E'] > midVec['T']) return { tag: 'φ+', label: 'expansive tendency' };
  return { tag: 'φ−', label: 'contractive tendency' };
}

export type Quadrant = 'A/S' | 'A/D' | 'R/S' | 'R/D';
export type NodeRole = 'N' | 'D';

export function positionalPolarity(subject: NodeRole, observer: NodeRole): {
  quadrant: Quadrant;
  operation: 'emit' | 'contain';
  dynamic: boolean;
} {
  if (subject === 'N' && observer === 'D') return { quadrant: 'A/S', operation: 'emit', dynamic: false };
  if (subject === 'D' && observer === 'N') return { quadrant: 'R/D', operation: 'contain', dynamic: true };
  if (subject === 'N') return { quadrant: 'A/D', operation: 'emit', dynamic: true };
  return { quadrant: 'R/S', operation: 'contain', dynamic: false };
}

export function quadrantLabel(q: Quadrant, lang: 'en' | 'es' = 'en'): string {
  const labels: Record<Quadrant, [string, string]> = {
    'A/S':['emits without changing','emite sin cambiar'],
    'A/D':['emits while changing','emite mientras cambia'],
    'R/S':['contains without changing','contiene sin cambiar'],
    'R/D':['contains and adapts','contiene y se adapta'],
  };
  return labels[q][lang === 'es' ? 1 : 0];
}

export interface CanonicalSignatureOptions {
  vec: Vec;
  signs?: Signs;
  observer?: string;
  center?: string;
  relation?: 'N ⊂ D' | 'D ⊃ N' | 'N ↔ D';
  detail?: 'High' | 'Medium' | 'Low';
}

function tokenIntensity(dim: Dim, signs?: Signs): number {
  const sign = signs?.[dim] ?? 0;
  return sign > 0 ? 0.9 : sign < 0 ? 0.1 : 0.5;
}

function token3(dim: Dim, signs: Signs | undefined, form: 0 | 1 | 2): string {
  return `(${dim},${tokenIntensity(dim, signs).toFixed(1)},${form})`;
}

function token4(dim: Dim, signs: Signs | undefined, form: 0 | 1 | 2, memory: 0 | 1 | 2): string {
  return `(${dim},${tokenIntensity(dim, signs).toFixed(1)},${form},${memory})`;
}

function rankedDims(vec: Vec, candidates: readonly Dim[], count: number): Dim[] {
  return [...candidates].sort((a, b) => vec[b] - vec[a]).slice(0, count);
}

export function buildCanonicalSignature(options: CanonicalSignatureOptions): string {
  const { vec, signs, observer, center = 'N ↔ D', relation = 'D ⊃ N', detail = 'High' } = options;
  const contextDims = rankedDims(vec, DIMS.filter(d => d !== 'Ξ'), 7);
  const nDims = rankedDims(vec, ['A','T','E','φe','F'], 4);
  const dDims = rankedDims(vec, ['R','S','Ω','M','V','φc'], 4);
  const motionDims = [...new Set<Dim>([...contextDims, ...nDims, ...dDims, 'φe', 'φc'])];
  const lines = [
    `[Context: ${nestedTags(['Ξ', ...contextDims])}]`,
    `[Center: ${center}]`,
    `[N: ${nestedTags(['Ξ', ...nDims])}]`,
    `[D: ${nestedTags(['Ξ', ...dDims])}]`,
    `[Relation: ${relation}]`,
    '[Breath: φe ↔ φc]',
    `[N Tokens] → ${nDims.map(d => token4(d, signs, 1, 1)).join('; ')}`,
    `[D Tokens] → ${dDims.map(d => token4(d, signs, 1, 1)).join('; ')}`,
    `[Context Token] → ${contextDims.map(d => token4(d, signs, 2, 2)).join('; ')}`,
    `[Motion: ${(['Ξ', ...motionDims] as Dim[]).map(d => token3(d, signs, d === 'Ξ' ? 2 : 1)).join('; ')}]`,
  ];
  if (observer) lines.push(`[Observer: ${observer}]`);
  lines.push(`[Detail: ${detail}]`);
  return lines.join('\n');
}

function lintTokens(source: string, field: string, expected: 3 | 4, issues: string[]) {
  const match = source.match(new RegExp(`\\[${field}:?\\]?[^\\n]*`, 'i'));
  if (!match) {
    if (field !== 'Motion') issues.push(`${field} is missing`);
    return;
  }
  const tokens = match[0].match(/\([^)]*\)/g) ?? [];
  if (!tokens.length) issues.push(`${field} has no tokens`);
  for (const token of tokens) {
    const parts = token.slice(1, -1).split(',').map(part => part.trim());
    if (parts.length !== expected) {
      issues.push(`${field} must use Token${expected}: ${token}`);
      continue;
    }
    if (!DIMS.includes(parts[0] as Dim)) issues.push(`Unknown dimension in ${field}: ${parts[0]}`);
    const numeric = parts.slice(1).map(Number);
    if (numeric.some(n => !Number.isFinite(n))) issues.push(`Non-numeric token in ${field}: ${token}`);
    if (numeric[0] < 0 || numeric[0] > 1) issues.push(`I outside [0,1] in ${field}: ${token}`);
    if (![0,1,2].includes(numeric[1])) issues.push(`F outside {0,1,2} in ${field}: ${token}`);
    if (expected === 4 && ![0,1,2].includes(numeric[2])) issues.push(`M outside {0,1,2} in ${field}: ${token}`);
  }
}

export function lintCanonicalSignature(source: string): string[] {
  const issues: string[] = [];
  const opens = (source.match(/\{/g) ?? []).length;
  const closes = (source.match(/\}/g) ?? []).length;
  if (opens !== closes) issues.push('Unbalanced nesting braces');
  if (!/\[Context:\s*Ξ\s*(?:\{|\])/.test(source)) issues.push('Context must open with Ξ');
  if (!/\[N:\s*Ξ\s*(?:\{|\])/.test(source)) issues.push('N must open with Ξ');
  if (!/\[D:\s*Ξ\s*(?:\{|\])/.test(source)) issues.push('D must open with Ξ');
  if (!/\[Center:\s*[^\]]+\]/.test(source)) issues.push('Center is missing');
  if (!/\[Relation:\s*(?:N ⊂ D|D ⊃ N|N ↔ D)\s*\]/.test(source)) issues.push('Relation must be N ⊂ D, D ⊃ N, or N ↔ D');
  if (!/\[Breath:\s*φe\s*↔\s*φc\s*\]/.test(source)) issues.push('Breath must preserve φe ↔ φc');
  if (!/\[Detail:\s*(?:High|Medium|Low)\s*\]/.test(source)) issues.push('Detail must be High, Medium, or Low');
  lintTokens(source, 'N Tokens', 4, issues);
  lintTokens(source, 'D Tokens', 4, issues);
  lintTokens(source, 'Context Token', 4, issues);
  lintTokens(source, 'Motion', 3, issues);
  return issues;
}

export function normalize(vec: Partial<Record<string, number>>): Vec {
  const out = {} as Vec;
  DIMS.forEach(d => {
    const v = vec[d] ?? 0.08;
    out[d] = Math.max(0, Math.min(1, Number(v) || 0.08));
  });
  return out;
}

export interface TranslationItem {
  dim: Dim;
  intensity: number;
  words: string[];
  desc: string;
}

export function translate(vec: Vec, domainKey: string): TranslationItem[] {
  return DIMS
    .map(d => ({ d, v: vec[d] }))
    .sort((a,b) => b.v - a.v)
    .slice(0, 4)
    .filter(x => x.v > 0.12)
    .map(({d, v}) => ({ dim: d, intensity: v, words: vocabularyFor(domainKey, d), desc: DIM_DESC[d] }));
}

export function makeSentence(translations: TranslationItem[], domainName: string, concept: string, seed = 0, lang: 'en' | 'es' = 'en'): string {
  const L = lang === 'es'
    ? { none: (c: string, d: string) => `"${c}" no tiene traducción clara en ${d}.`,
        pending: 'Traducción pendiente.',
        one: (d: string, a: string) => `En ${d}: ${a}.`,
        two: (d: string, a: string, b: string) => `En ${d}: ${a} en tensión con ${b}.`,
        three: (d: string, a: string, b: string, c: string) => `En ${d}: ${a} generando ${b} a través de ${c}.` }
    : { none: (c: string, d: string) => `"${c}" has no clear translation in ${d}.`,
        pending: 'Translation pending.',
        one: (d: string, a: string) => `In ${d}: ${a}.`,
        two: (d: string, a: string, b: string) => `In ${d}: ${a} in tension with ${b}.`,
        three: (d: string, a: string, b: string, c: string) => `In ${d}: ${a} generating ${b} through ${c}.` };
  if (!translations.length) return L.none(concept, domainName);
  const pick = (arr: string[], salt: number) => arr[Math.abs((seed + salt) % arr.length)] || arr[0];
  const parts = translations.slice(0,3).map((t, i) => pick(t.words, i)).filter(Boolean);
  if (!parts.length) return L.pending;
  if (parts.length === 1) return L.one(domainName, parts[0]);
  if (parts.length === 2) return L.two(domainName, parts[0], parts[1]);
  return L.three(domainName, parts[0], parts[1], parts[2]);
}

export function midpoint(a: Vec, b: Vec): Vec {
  const out = {} as Vec;
  DIMS.forEach(d => { out[d] = (a[d] + b[d]) / 2; });
  return out;
}

export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return h;
}

export function amalgam(a: number, b: number, curvature = 0): number {
  return Math.sqrt(Math.max(0, a * b)) + curvature;
}

export function xiCancellation(receptiveDynamic: number, activeStatic: number, pi: number): number {
  return pi * receptiveDynamic - (1 - pi) * activeStatic;
}

function dot(a: number[], b: number[]): number {
  return a.reduce((sum, value, i) => sum + value * (b[i] ?? 0), 0);
}

function norm(a: number[]): number {
  return Math.sqrt(dot(a, a));
}

function orthonormalize(basis: number[][]): number[][] {
  const result: number[][] = [];
  for (const original of basis) {
    const v = [...original];
    for (const q of result) {
      const projection = dot(v, q);
      for (let i = 0; i < v.length; i++) v[i] -= projection * q[i];
    }
    const length = norm(v);
    if (length > 1e-10) result.push(v.map(value => value / length));
  }
  return result;
}

export function projectVector(vector: number[], basis: number[][]): number[] {
  const result = Array<number>(vector.length).fill(0);
  for (const q of orthonormalize(basis)) {
    const projection = dot(vector, q);
    for (let i = 0; i < result.length; i++) result[i] += projection * (q[i] ?? 0);
  }
  return result;
}

/** APR v2: τᵢⱼ(X) = 1 − ‖PⱼPᵢX‖² / ‖PᵢX‖². Directional; not a metric. */
export function projectionTension(vector: number[], sourceBasis: number[][], targetBasis: number[][]): number {
  const sourceView = projectVector(vector, sourceBasis);
  const energy = dot(sourceView, sourceView);
  if (energy <= 1e-12) throw new Error('Projection tension is undefined for a zero source view.');
  const surviving = projectVector(sourceView, targetBasis);
  return Math.max(0, Math.min(1, 1 - dot(surviving, surviving) / energy));
}

export function vectorFromVec(vec: Vec): number[] {
  return DIMS.map(d => vec[d]);
}

export function dominantBasis(vec: Vec, count = 4): number[][] {
  return rankedDims(vec, DIMS, count).map(dim => DIMS.map(d => d === dim ? 1 : 0));
}

/** Degree of resonance ρ for real vector families; 0 means equal Gram matrices. */
export function gramResonance(a: number[][], b: number[][]): number {
  if (a.length !== b.length || !a.length) throw new Error('Gram resonance needs equally sized, non-empty families.');
  const gram = (family: number[][]) => family.map(x => family.map(y => dot(x, y)));
  const ga = gram(a);
  const gb = gram(b);
  let difference = 0;
  let energy = 0;
  for (let i = 0; i < ga.length; i++) {
    for (let j = 0; j < ga.length; j++) {
      difference += ((ga[i][j] ?? 0) - (gb[i][j] ?? 0)) ** 2;
      energy += (ga[i][j] ?? 0) ** 2;
    }
  }
  return energy <= 1e-12 ? 0 : Math.sqrt(difference) / Math.sqrt(energy);
}

export function indistinguishableAtResolution(a: number[], b: number[], epsilon: number, basis?: number[][]): boolean {
  const difference = a.map((value, i) => value - (b[i] ?? 0));
  const visible = basis ? projectVector(difference, basis) : difference;
  return norm(visible) <= Math.max(0, epsilon);
}

export interface DipoleReading {
  name: string;
  union: number;
  tension: number;
  polarity: number;
}

export interface DimensionalJourney {
  d13: Vec;
  d7: { dipoles: DipoleReading[]; curvature: number; coherence: number };
  d3: { being: number; becoming: number; relation: number };
  d2: { static: number; dynamic: number };
  d1: number;
  expanded13: Vec;
}

/** Kernel reduction. The signed 1D value is the event's measured dynamic−static polarity. */
export function dimensionalJourney(input: Vec): DimensionalJourney {
  const pairs: Array<[string, Dim, Dim]> = [
    ['Ξ–Ω','Ξ','Ω'], ['S–R','S','R'], ['T–E','T','E'],
    ['φe–φc','φe','φc'], ['A–F','A','F'], ['M–V','M','V'],
  ];
  const dipoles = pairs.map(([name, a, b]): DipoleReading => ({
    name,
    union: Math.sqrt(Math.abs(input[a] * input[b]) + 0.01),
    tension: Math.abs(input[a] - input[b]),
    polarity: input[a] - input[b],
  }));
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
  const being = mean([dipoles[0].union, dipoles[1].union]);
  const becoming = mean([dipoles[2].union, dipoles[3].union]);
  const relation = mean([dipoles[4].union, dipoles[5].union]);
  const staticValue = (being + relation) / 2;
  const dynamic = becoming;
  const coherence = mean(dipoles.map(d => d.union));
  const expanded13 = {} as Vec;
  DIMS.forEach((dim, index) => {
    const block = index < 4 ? being : index < 8 ? becoming : relation;
    expanded13[dim] = Math.max(0, Math.min(1, input[dim] * 0.5 + block * 0.5));
  });
  expanded13['∇'] = Math.max(0, Math.min(1, input['∇'] * 0.5 + (being + becoming + relation) / 6));
  return {
    d13: input,
    d7: { dipoles, curvature: input['∇'], coherence },
    d3: { being, becoming, relation },
    d2: { static: staticValue, dynamic },
    d1: Math.max(-1, Math.min(1, dynamic - staticValue)),
    expanded13,
  };
}

export function eventPolarity1D(event: Vec): number {
  return dimensionalJourney(event).d1;
}
