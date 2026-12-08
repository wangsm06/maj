import { describe, expect, it } from "vitest";
import {
  calculateStandardShanten,
  calculateTileShanten,
  isStandardWinningHand,
} from "./shanten";
import { createCounts } from "./tiles";
import { tiles } from "./testUtils";

describe("standard hand shanten", () => {
  it("recognizes a completed four-meld-and-pair hand", () => {
    const hand = tiles("123m456m789m111p22z");
    expect(hand).toHaveLength(14);
    expect(isStandardWinningHand(hand)).toBe(true);
    expect(calculateStandardShanten(createCounts(hand))).toBe(-1);
  });

  it("recognizes a tenpai two-sided wait", () => {
    const hand = tiles("123m456m789m11p23s");
    expect(hand).toHaveLength(13);
    expect(calculateTileShanten(hand)).toBe(0);
  });

  it("accounts for an existing concealed kan as one completed meld", () => {
    const concealed = tiles("123m456p789s11z");
    expect(concealed).toHaveLength(11);
    expect(isStandardWinningHand(concealed, 1)).toBe(true);
    expect(calculateTileShanten(concealed, 1)).toBe(-1);
  });

  it("does not treat seven pairs as a standard-hand win", () => {
    const sevenPairs = tiles("11223344556677z");
    expect(sevenPairs).toHaveLength(14);
    expect(isStandardWinningHand(sevenPairs)).toBe(false);
  });

  it("does not treat thirteen orphans as a standard-hand win", () => {
    const kokushi = tiles("19m19p19s12345671z");
    expect(kokushi).toHaveLength(14);
    expect(isStandardWinningHand(kokushi)).toBe(false);
  });

  it("gives a lower shanten to a useful draw", () => {
    const oneShanten = tiles("123m456m789m11p24s");
    const tenpai = tiles("123m456m789m11p234s");
    expect(calculateTileShanten(tenpai)).toBeLessThan(
      calculateTileShanten(oneShanten),
    );
  });
});
