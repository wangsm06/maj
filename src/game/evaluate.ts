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

export interface EvaluationContext {
  fixedMelds?: number;
  kanTypes?: TileType[];
}

function availableCopies(
  type: TileType,
  handCounts: number[],
  visibleCounts: number[],
): number {
  return Math.max(0, TILE_COPIES - handCounts[type] - visibleCounts[type]);
}

export function getEffectiveTiles(
  concealedCounts: number[],
  riverCounts: number[],
  context: EvaluationContext = {},
): EffectiveTile[] {
  const fixedMelds = context.fixedMelds ?? 0;
  const visibleCounts = [...riverCounts];
  for (const type of context.kanTypes ?? []) {
    visibleCounts[type] += TILE_COPIES;
  }

  const baseShanten = calculateStandardShanten(concealedCounts, fixedMelds);
  const effective: EffectiveTile[] = [];

  for (let type = 0; type < TILE_TYPE_COUNT; type += 1) {
    const remaining = availableCopies(type, concealedCounts, visibleCounts);
    if (remaining === 0) {
      continue;
    }

    concealedCounts[type] += 1;
    const drawShanten = calculateStandardShanten(concealedCounts, fixedMelds);
    concealedCounts[type] -= 1;

    if (drawShanten < baseShanten) {
      effective.push({ type, remaining });
    }
  }

  return effective;
}

export function analyzeDiscards(
  concealedHand: TileType[],
  river: TileType[],
  context: EvaluationContext = {},
): DiscardAnalysis {
  const fixedMelds = context.fixedMelds ?? 0;
  const expectedCount = 14 - fixedMelds * 3;
  if (concealedHand.length !== expectedCount) {
    throw new Error(`分析切牌时手牌必须为 ${expectedCount} 张`);
  }

  const handCounts = createCounts(concealedHand);
  const riverCounts = createCounts(river);
  const visibleCounts = [...riverCounts];
  for (const type of context.kanTypes ?? []) {
    visibleCounts[type] += TILE_COPIES;
  }
  const uniqueDiscards = [...new Set(concealedHand)].sort((left, right) => left - right);

  const unranked = uniqueDiscards.map<Omit<DiscardEvaluation, "isBest">>((discard) => {
    const remainingHandCounts = [...handCounts];
    remainingHandCounts[discard] -= 1;

    const virtualVisibleCounts = [...visibleCounts];
    virtualVisibleCounts[discard] += 1;

    const shanten = calculateStandardShanten(remainingHandCounts, fixedMelds);
    const effectiveTiles = getEffectiveTiles(
      remainingHandCounts,
      virtualVisibleCounts,
      { fixedMelds },
    );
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
