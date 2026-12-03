import type { TileType } from "./tiles";

const SUIT_OFFSET: Record<string, number> = {
  m: 0,
  p: 9,
  s: 18,
  z: 27,
};

export function tiles(notation: string): TileType[] {
  const result: TileType[] = [];
  for (const match of notation.matchAll(/([1-9]+)([mpsz])/g)) {
    const offset = SUIT_OFFSET[match[2]];
    for (const character of match[1]) {
      result.push(offset + Number(character) - 1);
    }
  }
  return result;
}
