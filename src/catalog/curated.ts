import type { ModelModality, ModelRuntime } from '../services/hf/registry';
import curatedFile from './curated.json';

export type CuratedPack = {
  id: string;
  repoId: string;
  modality: ModelModality;
  runtime: ModelRuntime;
  quants: string[];
  vramMb: number;
  flag?: string;
};

type CuratedFile = { packs: CuratedPack[] };

let cached: CuratedPack[] | null = null;

/** Value-import so `tsc` emits dist/catalog/curated.json (npm package omits src/). */
export function loadCuratedPacks(): CuratedPack[] {
  if (cached) return cached;
  const parsed = curatedFile as CuratedFile;
  cached = Array.isArray(parsed.packs) ? parsed.packs.slice() : [];
  return cached;
}

export function findCuratedPack(specId: string): CuratedPack | undefined {
  const packs = loadCuratedPacks();
  return packs.find(
    (p) => p.id === specId || p.repoId === specId || specId.startsWith(`${p.repoId}:`),
  );
}
