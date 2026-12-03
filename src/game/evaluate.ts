import { calculateStandardShanten } from "./shanten";
import {
  TILE_COPIES,
  TILE_TYPE_COUNT,
  createCounts,
  sortTiles,
  type TileType,
} from "./tiles";

export interface EffectiveTile {
  type: TileType;
  remaining: number;
}

export interface DiscardEvaluation {
  discard: TileType;
  shanten: number;
  effectiveTiles: EffectiveTile[];
  total: number;
  isBest: boolean;
}

export interface DiscardAnalysis {
  candidates: DiscardEvaluation[];
  bestDiscards: TileType[];
  bestShanten: number;
  bestTotal: number;
}

function availableCopies(
  type: TileType,
  handCounts: number[],
  riverCounts: number[],
): number {
  return Math.max(0, TILE_COPIES - handCounts[type] - riverCounts[type]);
}

export function getEffectiveTiles(
  hand13Counts: number[],
  riverCounts: number[],
): EffectiveTile[] {
  const baseShanten = calculateStandardShanten(hand13Counts);
  const effective: EffectiveTile[] = [];

  for (let type = 0; type < TILE_TYPE_COUNT; type += 1) {
    const remaining = availableCopies(type, hand13Counts, riverCounts);
    if (remaining === 0) {
      continue;
    }

    hand13Counts[type] += 1;
    const drawShanten = calculateStandardShanten(hand13Counts);
    hand13Counts[type] -= 1;

    if (drawShanten < baseShanten) {
      effective.push({ type, remaining });
    }
  }

  return effective;
}

export function analyzeDiscards(
  hand14: TileType[],
  river: TileType[],
): DiscardAnalysis {
  if (hand14.length !== 14) {
    throw new Error("分析切牌时手牌必须为 14 张");
  }

  const handCounts = createCounts(hand14);
  const riverCounts = createCounts(river);
  const uniqueDiscards = [...new Set(hand14)].sort((left, right) => left - right);

  const unranked = uniqueDiscards.map<Omit<DiscardEvaluation, "isBest">>((discard) => {
    const remainingHandCounts = [...handCounts];
    remainingHandCounts[discard] -= 1;

    const virtualRiverCounts = [...riverCounts];
    virtualRiverCounts[discard] += 1;

    const shanten = calculateStandardShanten(remainingHandCounts);
    const effectiveTiles = getEffectiveTiles(remainingHandCounts, virtualRiverCounts);
    const total = effectiveTiles.reduce((sum, tile) => sum + tile.remaining, 0);

    return {
      discard,
      shanten,
      effectiveTiles,
      total,
    };
  });

  const bestShanten = Math.min(...unranked.map((candidate) => candidate.shanten));
  const candidatesAtBestShanten = unranked.filter(
    (candidate) => candidate.shanten === bestShanten,
  );
  const bestTotal = Math.max(...candidatesAtBestShanten.map((candidate) => candidate.total));

  const candidates = unranked
    .map<DiscardEvaluation>((candidate) => ({
      ...candidate,
      isBest: candidate.shanten === bestShanten && candidate.total === bestTotal,
    }))
    .sort(
      (left, right) =>
        left.shanten - right.shanten ||
        right.total - left.total ||
        left.discard - right.discard,
    );

  return {
    candidates,
    bestDiscards: sortTiles(
      candidates.filter((candidate) => candidate.isBest).map((candidate) => candidate.discard),
    ),
    bestShanten,
    bestTotal,
  };
}

export function findEvaluation(
  analysis: DiscardAnalysis,
  discard: TileType,
): DiscardEvaluation {
  const evaluation = analysis.candidates.find((candidate) => candidate.discard === discard);
  if (!evaluation) {
    throw new Error(`没有找到切出 ${discard} 的分析结果`);
  }
  return evaluation;
}
