import {
  analyzeDiscards,
  findEvaluation,
  type DiscardAnalysis,
  type DiscardEvaluation,
} from "./evaluate";
import { isStandardWinningHand } from "./shanten";
import { validateCustomHand } from "./input";
import {
  TILE_COPIES,
  TILE_TYPE_COUNT,
  createCounts,
  sortTiles,
  type TileType,
} from "./tiles";

export type GameMode = "hint" | "training";
export type GameOutcome = "playing" | "won" | "exhausted";

export interface DiscardFeedback {
  actual: DiscardEvaluation;
  analysis: DiscardAnalysis;
}

export interface GameState {
  mode: GameMode;
  hand: TileType[];
  drawn: TileType | null;
  river: TileType[];
  wall: TileType[];
  kans: TileType[];
  turn: number;
  outcome: GameOutcome;
  feedback: DiscardFeedback | null;
}

function shuffleTilesWithRandom(
  items: TileType[],
  random: () => number,
): TileType[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function drawNext(state: GameState, advanceTurn = true): GameState {
  if (state.outcome !== "playing") {
    return state;
  }

  if (state.wall.length === 0) {
    return {
      ...state,
      drawn: null,
      outcome: "exhausted",
    };
  }

  const wall = [...state.wall];
  const drawn = wall.pop() ?? null;
  if (drawn === null) {
    return {
      ...state,
      outcome: "exhausted",
    };
  }

  const completeHand = [...state.hand, drawn];
  return {
    ...state,
    wall,
    drawn,
    turn: advanceTurn ? state.turn + 1 : state.turn,
    outcome: isStandardWinningHand(completeHand, state.kans.length)
      ? "won"
      : "playing",
  };
}

function startWithHand(
  mode: GameMode,
  hand: TileType[],
  wall: TileType[],
): GameState {
  return drawNext({
    mode,
    hand: sortTiles(hand),
    drawn: null,
    river: [],
    wall,
    kans: [],
    turn: 0,
    outcome: "playing",
    feedback: null,
  });
}

export function createRandomGame(
  mode: GameMode,
  random: () => number = Math.random,
): GameState {
  const allTiles: TileType[] = [];
  for (let type = 0; type < TILE_TYPE_COUNT; type += 1) {
    for (let copy = 0; copy < TILE_COPIES; copy += 1) {
      allTiles.push(type);
    }
  }

  const shuffled = shuffleTilesWithRandom(allTiles, random);
  const hand = shuffled.slice(0, 13);
  const wall = shuffled.slice(13);
  return startWithHand(mode, hand, wall);
}

export function createCustomGame(
  hand: TileType[],
  mode: GameMode,
  random: () => number = Math.random,
): GameState {
  validateCustomHand(hand);

  const selectedCounts = createCounts(hand);
  const wall: TileType[] = [];
  for (let type = 0; type < TILE_TYPE_COUNT; type += 1) {
    const remaining = TILE_COPIES - selectedCounts[type];
    for (let copy = 0; copy < remaining; copy += 1) {
      wall.push(type);
    }
  }

  const concealedHand = sortTiles(hand.slice(0, 13));
  const drawn = hand[13];
  const state: GameState = {
    mode,
    hand: concealedHand,
    drawn,
    river: [],
    wall: shuffleTilesWithRandom(wall, random),
    kans: [],
    turn: 1,
    outcome: isStandardWinningHand([...concealedHand, drawn]) ? "won" : "playing",
    feedback: null,
  };
  return state;
}

export function discardTile(
  state: GameState,
  source: "hand" | "drawn",
  handIndex?: number,
): GameState {
  if (state.outcome !== "playing" || state.drawn === null) {
    return state;
  }

  let discard: TileType;
  let nextHand: TileType[];

  if (source === "drawn") {
    discard = state.drawn;
    nextHand = state.hand;
  } else {
    if (
      handIndex === undefined ||
      handIndex < 0 ||
      handIndex >= state.hand.length
    ) {
      return state;
    }
    discard = state.hand[handIndex];
    nextHand = sortTiles([
      ...state.hand.slice(0, handIndex),
      ...state.hand.slice(handIndex + 1),
      state.drawn,
    ]);
  }

  const completeHand = [...state.hand, state.drawn];
  const analysis = analyzeDiscards(completeHand, state.river, {
    fixedMelds: state.kans.length,
    kanTypes: state.kans,
  });
  const actual = findEvaluation(analysis, discard);

  return drawNext({
    ...state,
    hand: nextHand,
    drawn: null,
    river: [...state.river, discard],
    feedback: { actual, analysis },
  });
}

export function getKanOptions(state: GameState): TileType[] {
  if (
    state.outcome !== "playing" ||
    state.drawn === null ||
    state.kans.length >= 4
  ) {
    return [];
  }

  return [...new Set([...state.hand, state.drawn])]
    .filter(
      (type) =>
        state.hand.filter((tile) => tile === type).length +
          (state.drawn === type ? 1 : 0) ===
        TILE_COPIES,
    )
    .sort((left, right) => left - right);
}

export function declareConcealedKan(
  state: GameState,
  type: TileType,
): GameState {
  if (!getKanOptions(state).includes(type)) {
    return state;
  }

  const completeHand = [...state.hand, state.drawn as TileType];
  let removed = 0;
  const remainingHand = completeHand.filter((tile) => {
    if (tile === type && removed < TILE_COPIES) {
      removed += 1;
      return false;
    }
    return true;
  });

  return drawNext(
    {
      ...state,
      hand: sortTiles(remainingHand),
      drawn: null,
      kans: [...state.kans, type],
      feedback: null,
    },
    false,
  );
}

export function changeGameMode(state: GameState, mode: GameMode): GameState {
  return { ...state, mode };
}
