import { hashString } from "./engine";

export type HolographicKey = readonly (string | number)[];

export interface HolographicRecall {
  key: (string | number)[];
  similarity: number;
  margin: number;
  certainty: number;
}

export interface HolographicSnapshot {
  dimension: number;
  seed: number;
  memory: number[];
  library: Array<{ key: (string | number)[]; vector: number[] }>;
}

function normalize(vector: Float64Array): Float64Array {
  let energy = 0;
  for (const value of vector) energy += value * value;
  const length = Math.sqrt(energy);
  return length > 1e-12 ? vector.map(value => value / length) : vector;
}

function randomGenerator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fixed-size holographic reduced representation using circular convolution/correlation. */
export class HolographicMemory {
  readonly dimension: number;
  readonly seed: number;
  private memory: Float64Array;
  private library = new Map<string, Float64Array>();

  constructor(dimension = 256, seed = 0) {
    if (!Number.isInteger(dimension) || dimension < 8) throw new Error("HRR dimension must be an integer ≥ 8.");
    this.dimension = dimension;
    this.seed = seed;
    this.memory = new Float64Array(dimension);
  }

  get size(): number {
    return this.memory.length;
  }

  private feature(token: string): Float64Array {
    const random = randomGenerator(hashString(`${this.seed}:${token}`));
    const vector = new Float64Array(this.dimension);
    for (let i = 0; i < this.dimension; i++) {
      const u1 = Math.max(1e-12, random());
      const u2 = random();
      vector[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    return normalize(vector);
  }

  encode(key: HolographicKey): Float64Array {
    const result = new Float64Array(this.dimension);
    key.forEach((part, index) => {
      const feature = this.feature(`${index}:${String(part)}`);
      for (let i = 0; i < this.dimension; i++) result[i] += feature[i];
    });
    return normalize(result);
  }

  bind(a: Float64Array, b: Float64Array): Float64Array {
    const result = new Float64Array(this.dimension);
    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        result[(i + j) % this.dimension] += a[i] * b[j];
      }
    }
    return result;
  }

  unbind(memory: Float64Array, context: Float64Array): Float64Array {
    const result = new Float64Array(this.dimension);
    for (let i = 0; i < this.dimension; i++) {
      for (let j = 0; j < this.dimension; j++) {
        result[j] += memory[(i + j) % this.dimension] * context[i];
      }
    }
    return result;
  }

  learn(context: HolographicKey, next: HolographicKey): void {
    const contextVector = this.encode(context);
    const nextVector = this.encode(next);
    const serialized = JSON.stringify(next);
    if (!this.library.has(serialized)) this.library.set(serialized, nextVector);
    const binding = this.bind(contextVector, nextVector);
    for (let i = 0; i < this.dimension; i++) this.memory[i] += binding[i];
  }

  recall(context: HolographicKey): HolographicRecall | null {
    if (!this.library.size) return null;
    const retrieved = normalize(this.unbind(this.memory, this.encode(context)));
    const candidates: Array<{ key: (string | number)[]; similarity: number }> = [];
    for (const [serialized, vector] of this.library) {
      let similarity = 0;
      for (let i = 0; i < this.dimension; i++) similarity += vector[i] * retrieved[i];
      candidates.push({ key: JSON.parse(serialized) as (string | number)[], similarity });
    }
    candidates.sort((a, b) => b.similarity - a.similarity);
    const best = candidates[0];
    const second = candidates[1]?.similarity ?? 0;
    const margin = best.similarity - second;
    return {
      key: best.key,
      similarity: best.similarity,
      margin,
      certainty: margin / Math.max(Math.abs(best.similarity), 1e-12),
    };
  }

  snapshot(): HolographicSnapshot {
    return {
      dimension: this.dimension,
      seed: this.seed,
      memory: Array.from(this.memory),
      library: [...this.library].map(([serialized, vector]) => ({
        key: JSON.parse(serialized) as (string | number)[],
        vector: Array.from(vector),
      })),
    };
  }

  static restore(snapshot: HolographicSnapshot): HolographicMemory {
    const memory = new HolographicMemory(snapshot.dimension, snapshot.seed);
    memory.memory = Float64Array.from(snapshot.memory);
    snapshot.library.forEach(entry => {
      memory.library.set(JSON.stringify(entry.key), Float64Array.from(entry.vector));
    });
    return memory;
  }
}
