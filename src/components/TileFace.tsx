import type { CSSProperties, MouseEventHandler } from "react";
import { TILE_META, type TileType } from "../game/tiles";

interface TileFaceProps {
  tile?: TileType;
  back?: boolean;
  size?: "normal" | "mini" | "river" | "palette";
  highlighted?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  onContextMenu?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  title?: string;
  className?: string;
}

function spriteStyle(row: number, column: number): CSSProperties {
  return {
    "--tile-row": row,
    "--tile-column": column,
    backgroundPosition: `${(column / 9) * 100}% ${(row / 3) * 100}%`,
  } as CSSProperties;
}

export function TileFace({
  tile,
  back = false,
  size = "normal",
  highlighted = false,
  selected = false,
  dimmed = false,
  onClick,
  onContextMenu,
  disabled = false,
  title,
  className = "",
}: TileFaceProps) {
  const row = back ? 3 : tile === undefined ? 3 : TILE_META[tile].row;
  const column = back ? 0 : tile === undefined ? 0 : TILE_META[tile].column;
  const label = back ? "牌背" : tile === undefined ? "未知牌" : TILE_META[tile].name;
  const sizeClass = size === "palette" ? "tile-palette-face" : `tile-${size}`;
  const classes = [
    "tile-face",
    sizeClass,
    highlighted ? "is-highlighted" : "",
    selected ? "is-selected" : "",
    dimmed ? "is-dimmed" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const style = spriteStyle(row, column);

  if (onClick || onContextMenu) {
    return (
      <button
        type="button"
        className={`${classes} tile-button`}
        style={style}
        aria-label={title ?? label}
        title={title ?? label}
        onClick={onClick}
        onContextMenu={onContextMenu}
        disabled={disabled}
      />
    );
  }

  return (
    <span
      className={classes}
      style={style}
      role="img"
      aria-label={title ?? label}
      title={title ?? label}
    />
  );
}
