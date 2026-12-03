import { describe, expect, it } from "vitest";
import { parseTileText } from "./input";
import { tiles } from "./testUtils";

describe("custom hand input", () => {
  it("parses compact suit notation", () => {
    expect(parseTileText("123m456p789s1122z")).toEqual(
      tiles("123m456p789s1122z"),
    );
  });

  it("parses Chinese tile names and spaced notation", () => {
    expect(parseTileText("1m 2m 3m 1p 2p 3p 1s 2s 3s 东 南 西 北")).toEqual(
      tiles("123m123p123s1234z"),
    );
  });

  it("rejects the wrong number of tiles", () => {
    expect(() => parseTileText("123m")).toThrow("恰好 13 张");
  });

  it("rejects more than four copies of one tile", () => {
    expect(() => parseTileText("11111m234p567s12z")).toThrow("超过 4 张");
  });
});
