export type TileType = number;

export const TILE_TYPE_COUNT = 34;
export const TILE_COPIES = 4;

export type TileSuit = "man" | "pin" | "sou" | "honor";

export interface TileMeta {
  type: TileType;
  suit: TileSuit;
  rank: number;
  name: string;
  shortName: string;
  row: number;
  column: number;
}

const HONOR_NAMES = ["东", "南", "西", "北", "白", "发", "中"] as const;
const HONOR_LONG_NAMES = ["东风", "南风", "西风", "北风", "白板", "发财", "红中"] as const;

function suitMeta(type: TileType): Omit<TileMeta, "type"> {
  if (type < 9) {
    const rank = type + 1;
    return {
      suit: "man",
      rank,
      name: `${rank}万`,
      shortName: `${rank}万`,
      row: 0,
      column: rank,
    };
  }

  if (type < 18) {
    const rank = type - 8;
    return {
      suit: "pin",
      rank,
      name: `${rank}筒`,
      shortName: `${rank}筒`,
      row: 1,
      column: rank,
    };
  }

  if (type < 27) {
    const rank = type - 17;
    return {
      suit: "sou",
      rank,
      name: `${rank}索`,
      shortName: `${rank}索`,
      row: 2,
      column: rank,
    };
  }

  const honorIndex = type - 27;
  return {
    suit: "honor",
    rank: honorIndex + 1,
    name: HONOR_LONG_NAMES[honorIndex],
    shortName: HONOR_NAMES[honorIndex],
    row: 3,
    column: honorIndex + 1,
  };
}

export const TILE_META: TileMeta[] = Array.from(
  { length: TILE_TYPE_COUNT },
  (_, type) => ({
    type,
    ...suitMeta(type),
  }),
);

export const NUMERIC_TILE_GROUPS = [
  { suit: "man" as const, label: "万子", tiles: TILE_META.slice(0, 9) },
  { suit: "pin" as const, label: "筒子", tiles: TILE_META.slice(9, 18) },
  { suit: "sou" as const, label: "索子", tiles: TILE_META.slice(18, 27) },
  { suit: "honor" as const, label: "字牌", tiles: TILE_META.slice(27, 34) },
];

export function createCounts(tiles: TileType[] = []): number[] {
  const counts = Array<number>(TILE_TYPE_COUNT).fill(0);
  for (const tile of tiles) {
    if (tile < 0 || tile >= TILE_TYPE_COUNT) {
      throw new Error(`无效的牌型编号：${tile}`);
    }
    counts[tile] += 1;
  }
  return counts;
}

export function sortTiles(tiles: TileType[]): TileType[] {
  return [...tiles].sort((left, right) => left - right);
}

export function tileName(type: TileType): string {
  return TILE_META[type]?.name ?? "未知牌";
}

export function tileShortName(type: TileType): string {
  return TILE_META[type]?.shortName ?? "?";
}

export function formatTileNames(tiles: TileType[], separator = "、"): string {
  return tiles.map(tileName).join(separator);
}

export function shuffled<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}
