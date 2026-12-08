import {
  TILE_COPIES,
  TILE_TYPE_COUNT,
  createCounts,
  tileName,
  type TileType,
} from "./tiles";

const HONOR_ALIASES: Record<string, TileType> = {
  东: 27,
  東: 27,
  南: 28,
  西: 29,
  北: 30,
  白: 31,
  白板: 31,
  发: 32,
  發: 32,
  发财: 32,
  中: 33,
  红中: 33,
};

const SUIT_INDEX: Record<string, number> = {
  m: 0,
  p: 9,
  s: 18,
  z: 27,
};

const CHINESE_SUIT_INDEX: Record<string, number> = {
  万: 0,
  筒: 9,
  索: 18,
  条: 18,
};

export const CUSTOM_HAND_SIZE = 14;

function normalizeInput(input: string): string {
  return input
    .replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10))
    .toLowerCase();
}

function addDigitRun(
  result: TileType[],
  digits: string,
  suit: string,
  input: string,
): void {
  const startIndex = SUIT_INDEX[suit];
  if (startIndex === undefined) {
    throw new Error(`无法识别牌名中的花色：“${suit}”`);
  }

  for (const character of digits) {
    const rank = Number(character);
    if (rank < 1 || rank > 9) {
      throw new Error(`牌名“${rank}${suit}”超出数字牌范围`);
    }
    if (suit === "z" && rank > 7) {
      throw new Error(`字牌只能使用 1z 至 7z：“${rank}z”`);
    }
    result.push(startIndex + rank - 1);
  }

  if (result.length > 14) {
    throw new Error(`“${input}”中输入了过多牌张`);
  }
}

export function validateCustomHand(tiles: TileType[]): void {
  if (tiles.length !== CUSTOM_HAND_SIZE) {
    throw new Error(
      `需要恰好 ${CUSTOM_HAND_SIZE} 张牌，当前是 ${tiles.length} 张`,
    );
  }

  const counts = createCounts(tiles);
  const invalidType = counts.findIndex((count) => count > TILE_COPIES);
  if (invalidType >= 0) {
    throw new Error(`${tileName(invalidType)}超过 4 张`);
  }
}

export function parseTileText(input: string): TileType[] {
  const normalized = normalizeInput(input).trim();
  if (!normalized) {
    throw new Error("请输入牌名");
  }

  const result: TileType[] = [];
  const compactPattern = /([1-9]+)\s*([mpsz])/g;
  const remainder = normalized.replace(compactPattern, (_, digits: string, suit: string) => {
    addDigitRun(result, digits, suit, normalized);
    return " ";
  });

  const tokens = remainder
    .replace(/[，、,/|;；]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  for (const token of tokens) {
    if (HONOR_ALIASES[token] !== undefined) {
      result.push(HONOR_ALIASES[token]);
      continue;
    }

    const numericChinese = token.match(/^([1-9])([万筒索条])$/);
    if (numericChinese) {
      const startIndex = CHINESE_SUIT_INDEX[numericChinese[2]];
      result.push(startIndex + Number(numericChinese[1]) - 1);
      continue;
    }

    const spacedNotation = token.match(/^([1-9])([mpsz])$/);
    if (spacedNotation) {
      addDigitRun(result, spacedNotation[1], spacedNotation[2], normalized);
      continue;
    }

    throw new Error(`无法识别牌名：“${token}”。可输入如 123m456p789s1122z1z`);
  }

  validateCustomHand(result);
  return result;
}

export function countSelectedTiles(tiles: TileType[]): number[] {
  const counts = Array<number>(TILE_TYPE_COUNT).fill(0);
  for (const tile of tiles) {
    counts[tile] += 1;
  }
  return counts;
}
