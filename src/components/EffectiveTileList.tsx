import type { EffectiveTile } from "../game/evaluate";
import { TileFace } from "./TileFace";

interface EffectiveTileListProps {
  tiles: EffectiveTile[];
  emptyText?: string;
}

export function EffectiveTileList({
  tiles,
  emptyText = "没有有效进张",
}: EffectiveTileListProps) {
  if (tiles.length === 0) {
    return <span className="muted-text">{emptyText}</span>;
  }

  return (
    <div className="effective-tiles" aria-label="有效进张牌种">
      {tiles.map(({ type, remaining }) => (
        <span className="effective-tile" key={type}>
          <TileFace tile={type} size="mini" />
          <span>×{remaining}</span>
        </span>
      ))}
    </div>
  );
}
