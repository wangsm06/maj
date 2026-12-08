import { describe, expect, it } from "vitest";
import {
  createCustomGame,
  declareConcealedKan,
  discardTile,
  getKanOptions,
} from "./game";
import { tiles } from "./testUtils";

describe("game flow", () => {
  it("starts a custom fourteen-tile hand with its last tile as the draw", () => {
    const game = createCustomGame(
      tiles("123m456m789m11p24s9s"),
      "hint",
      () => 0.37,
    );

    expect(game.hand).toHaveLength(13);
    expect(game.drawn).toBe(26);
    expect(game.wall).toHaveLength(122);
    expect(game.turn).toBe(1);
    expect(game.river).toHaveLength(0);
  });

  it("records a discard, evaluates it, and automatically draws next", () => {
    const game = createCustomGame(
      tiles("123m456m789m11p24s9s"),
      "training",
      () => 0.37,
    );
    const discard = game.drawn!;
    const next = discardTile(game, "drawn");

    expect(next.river).toEqual([discard]);
    expect(next.feedback).not.toBeNull();
    expect(next.feedback?.actual.discard).toBe(discard);
    expect(next.turn).toBe(2);
    expect(next.drawn).not.toBeNull();
  });

  it("ends in an exhausted draw when the wall is empty", () => {
    const game = createCustomGame(
      tiles("123m456m789m11p24s9s"),
      "hint",
      () => 0.37,
    );
    const next = discardTile({ ...game, wall: [] }, "drawn");

    expect(next.outcome).toBe("exhausted");
    expect(next.drawn).toBeNull();
    expect(next.feedback).not.toBeNull();
  });

  it("automatically wins when the drawn tile completes a standard hand", () => {
    const game = createCustomGame(
      tiles("123m456m789m123p11z"),
      "hint",
      () => 0.999999,
    );

    expect(game.drawn).toBe(27);
    expect(game.outcome).toBe("won");
  });

  it("declares a concealed kan and draws a replacement tile in the same turn", () => {
    const game = createCustomGame(
      tiles("123p456p789s5555m1z"),
      "hint",
      () => 0.37,
    );

    expect(getKanOptions(game)).toEqual([4]);
    const next = declareConcealedKan(game, 4);

    expect(next.kans).toEqual([4]);
    expect(next.hand).toHaveLength(10);
    expect(next.drawn).not.toBeNull();
    expect(next.turn).toBe(game.turn);
    expect(next.wall).toHaveLength(game.wall.length - 1);
  });
});
