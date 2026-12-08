import { describe, expect, it } from "vitest";
import { analyzeDiscards, getEffectiveTiles } from "./evaluate";
import { createCounts } from "./tiles";
import { tiles } from "./testUtils";

describe("effective draws", () => {
  it("counts a two-sided wait as eight remaining tiles", () => {
    const hand = tiles("123m456m789m11p23s");
    const effective = getEffectiveTiles(createCounts(hand), createCounts([]));

    expect(effective).toEqual([
      { type: 18, remaining: 4 },
      { type: 21, remaining: 4 },
    ]);
    expect(effective.reduce((sum, tile) => sum + tile.remaining, 0)).toBe(8);
  });

  it("deducts effective tiles already visible in the river", () => {
    const hand = tiles("123m456m789m11p23s");
    const river = tiles("14s");
    const effective = getEffectiveTiles(createCounts(hand), createCounts(river));

    expect(effective).toEqual([
      { type: 18, remaining: 3 },
      { type: 21, remaining: 3 },
    ]);
  });

  it("counts effective draws with one fixed concealed kan", () => {
    const hand = tiles("123m456p789s1z");
    const effective = getEffectiveTiles(createCounts(hand), createCounts([]), {
      fixedMelds: 1,
      kanTypes: [4],
    });

    expect(effective).toEqual([{ type: 27, remaining: 3 }]);
  });

  it("analyzes an eleven-tile concealed hand after one kan", () => {
    const hand = tiles("123m456p789s12p");
    const analysis = analyzeDiscards(hand, [], {
      fixedMelds: 1,
      kanTypes: [4],
    });

    expect(analysis.candidates.length).toBeGreaterThan(0);
    expect(analysis.bestShanten).toBeGreaterThanOrEqual(0);
  });

  it("marks every discard tied for best", () => {
    const hand = tiles("123m456m789m11p23s9m");
    const analysis = analyzeDiscards(hand, []);
    const best = analysis.candidates.filter((candidate) => candidate.isBest);

    expect(best.length).toBeGreaterThan(0);
    expect(analysis.bestDiscards.sort()).toEqual(
      best.map((candidate) => candidate.discard).sort(),
    );
    expect(best.every((candidate) => candidate.shanten === analysis.bestShanten)).toBe(
      true,
    );
    expect(best.every((candidate) => candidate.total === analysis.bestTotal)).toBe(true);
  });

  it("prioritizes a lower shanten before effective-tile volume", () => {
    const hand = tiles("13m456p789s11223z9p");
    const analysis = analyzeDiscards(hand, []);

    expect(analysis.bestShanten).toBe(
      Math.min(...analysis.candidates.map((candidate) => candidate.shanten)),
    );
  });
});
