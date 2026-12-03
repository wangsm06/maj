import { describe, expect, it } from "vitest";
import { createCustomGame, discardTile } from "./game";
import { tiles } from "./testUtils";

describe("game flow", () => {
  it("starts a custom thirteen-tile hand with one automatic draw", () => {
    const game = createCustomGame(tiles("123m456m789m11p23s"), "hint", () => 0.37);

    expect(game.hand).toHaveLength(13);
    expect(game.drawn).not.toBeNull();
    expect(game.wall).toHaveLength(122);
    expect(game.turn).toBe(1);
    expect(game.river).toHaveLength(0);
  });

  it("records a discard, evaluates it, and automatically draws next", () => {
    const game = createCustomGame(tiles("123m456m789m11p23s"), "training", () => 0.37);
    const discard = game.drawn!;
    const next = discardTile(game, "drawn");

    expect(next.river).toEqual([discard]);
    expect(next.feedback).not.toBeNull();
    expect(next.feedback?.actual.discard).toBe(discard);
    expect(next.turn).toBe(2);
    expect(next.drawn).not.toBeNull();
  });

  it("ends in an exhausted draw when the wall is empty", () => {
    const game = createCustomGame(tiles("123m456m789m11p23s"), "hint", () => 0.37);
    const next = discardTile({ ...game, wall: [] }, "drawn");

    expect(next.outcome).toBe("exhausted");
    expect(next.drawn).toBeNull();
    expect(next.feedback).not.toBeNull();
  });

  it("automatically wins when the drawn tile completes a standard hand", () => {
    const game = createCustomGame(
      tiles("123m456m789m123p7z"),
      "hint",
      () => 0.999999,
    );

    expect(game.drawn).toBe(33);
    expect(game.outcome).toBe("won");
  });
});
