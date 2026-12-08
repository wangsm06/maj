import { TILE_TYPE_COUNT, createCounts, type TileType } from "./tiles";

const shantenCache = new Map<string, number>();

function countsKey(counts: number[]): string {
  return counts.join("");
}

function isCompleteMeldShape(counts: number[]): boolean {
  let index = 0;
  while (index < TILE_TYPE_COUNT && counts[index] === 0) {
    index += 1;
  }

  if (index === TILE_TYPE_COUNT) {
    return true;
  }

  if (counts[index] >= 3) {
    counts[index] -= 3;
    const works = isCompleteMeldShape(counts);
    counts[index] += 3;
    if (works) {
      return true;
    }
  }

  const rankIndex = index % 9;
  const isNumeric = index < 27;
  if (
    isNumeric &&
    rankIndex <= 6 &&
    counts[index + 1] > 0 &&
    counts[index + 2] > 0
  ) {
    counts[index] -= 1;
    counts[index + 1] -= 1;
    counts[index + 2] -= 1;
    const works = isCompleteMeldShape(counts);
    counts[index] += 1;
    counts[index + 1] += 1;
    counts[index + 2] += 1;
    if (works) {
      return true;
    }
  }

  return false;
}

export function isStandardWinningHand(
  tiles: TileType[],
  fixedMelds = 0,
): boolean {
  if (tiles.length !== 14 - fixedMelds * 3) {
    return false;
  }

  const counts = createCounts(tiles);
  for (let pair = 0; pair < TILE_TYPE_COUNT; pair += 1) {
    if (counts[pair] < 2) {
      continue;
    }

    counts[pair] -= 2;
    const restFormsFourMelds = isCompleteMeldShape(counts);
    counts[pair] += 2;

    if (restFormsFourMelds) {
      return true;
    }
  }

  return false;
}

/**
 * Standard-hand shanten: only four melds plus one pair is treated as a win.
 * A completed standard hand returns -1, tenpai returns 0.
 */
export function calculateStandardShanten(
  countsInput: number[],
  fixedMelds = 0,
): number {
  const cacheKey = `${fixedMelds}|${countsKey(countsInput)}`;
  const cached = shantenCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const counts = [...countsInput];
  const memo = new Map<string, number>();
  const remainingMeldSlots = Math.max(0, 4 - fixedMelds);

  function solve(
    start: number,
    melds: number,
    partials: number,
    hasPair: boolean,
  ): number {
    while (start < TILE_TYPE_COUNT && counts[start] === 0) {
      start += 1;
    }

    if (start === TILE_TYPE_COUNT) {
      const usablePartials = Math.min(
        partials,
        Math.max(0, remainingMeldSlots - melds),
      );
      return (
        8 -
        (fixedMelds + melds) * 2 -
        usablePartials -
        (hasPair ? 1 : 0)
      );
    }

    const memoKey = `${countsKey(counts)}|${start}|${melds}|${partials}|${hasPair ? 1 : 0}`;
    const memoized = memo.get(memoKey);
    if (memoized !== undefined) {
      return memoized;
    }

    let best = 8;
    const rankIndex = start % 9;
    const isNumeric = start < 27;

    // Leave one copy unused.
    counts[start] -= 1;
    best = Math.min(best, solve(start, melds, partials, hasPair));
    counts[start] += 1;

    if (melds < remainingMeldSlots && counts[start] >= 3) {
      counts[start] -= 3;
      best = Math.min(best, solve(start, melds + 1, partials, hasPair));
      counts[start] += 3;
    }

    if (
      melds < remainingMeldSlots &&
      isNumeric &&
      rankIndex <= 6 &&
      counts[start + 1] > 0 &&
      counts[start + 2] > 0
    ) {
      counts[start] -= 1;
      counts[start + 1] -= 1;
      counts[start + 2] -= 1;
      best = Math.min(best, solve(start, melds + 1, partials, hasPair));
      counts[start] += 1;
      counts[start + 1] += 1;
      counts[start + 2] += 1;
    }

    if (!hasPair && counts[start] >= 2) {
      counts[start] -= 2;
      best = Math.min(best, solve(start, melds, partials, true));
      counts[start] += 2;
    }

    if (melds + partials < remainingMeldSlots && counts[start] >= 2) {
      counts[start] -= 2;
      best = Math.min(best, solve(start, melds, partials + 1, hasPair));
      counts[start] += 2;
    }

    if (melds + partials < remainingMeldSlots && isNumeric) {
      if (rankIndex <= 7 && counts[start + 1] > 0) {
        counts[start] -= 1;
        counts[start + 1] -= 1;
        best = Math.min(best, solve(start, melds, partials + 1, hasPair));
        counts[start] += 1;
        counts[start + 1] += 1;
      }

      if (rankIndex <= 6 && counts[start + 2] > 0) {
        counts[start] -= 1;
        counts[start + 2] -= 1;
        best = Math.min(best, solve(start, melds, partials + 1, hasPair));
        counts[start] += 1;
        counts[start + 2] += 1;
      }
    }

    memo.set(memoKey, best);
    return best;
  }

  const shanten = solve(0, 0, 0, false);
  shantenCache.set(cacheKey, shanten);
  return shanten;
}

export function calculateTileShanten(tiles: TileType[], fixedMelds = 0): number {
  return calculateStandardShanten(createCounts(tiles), fixedMelds);
}
