import { useEffect, useMemo, useState } from "react";
import {
  NUMERIC_TILE_GROUPS,
  TILE_META,
  tileName,
  type TileType,
} from "../game/tiles";
import {
  CUSTOM_HAND_SIZE,
  countSelectedTiles,
  parseTileText,
} from "../game/input";
import { TileFace } from "./TileFace";

interface CustomHandDialogProps {
  open: boolean;
  onClose: () => void;
  onStart: (hand: TileType[]) => void;
}

export function CustomHandDialog({
  open,
  onClose,
  onStart,
}: CustomHandDialogProps) {
  const [selected, setSelected] = useState<TileType[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }

    setSelected([]);
    setText("");
    setError("");
  }, [open]);

  const counts = useMemo(() => countSelectedTiles(selected), [selected]);
  const concealedEntries = selected
    .slice(0, -1)
    .map((tile, originalIndex) => ({ tile, originalIndex }))
    .sort(
      (left, right) =>
        left.tile - right.tile || left.originalIndex - right.originalIndex,
    );
  const drawnEntry =
    selected.length > 0
      ? { tile: selected[selected.length - 1], originalIndex: selected.length - 1 }
      : null;

  if (!open) {
    return null;
  }

  function addTile(tile: TileType) {
    if (selected.length >= CUSTOM_HAND_SIZE) {
      setError(`已经选满 ${CUSTOM_HAND_SIZE} 张，请先移除一张`);
      return;
    }
    if (counts[tile] >= 4) {
      setError(`${tileName(tile)}最多只能选 4 张`);
      return;
    }

    setError("");
    setSelected((current) => [...current, tile]);
  }

  function removeTile(index: number) {
    setError("");
    setSelected((current) => current.filter((_, tileIndex) => tileIndex !== index));
  }

  function applyText() {
    try {
      const parsed = parseTileText(text);
      setSelected(parsed);
      setError("");
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : "无法解析牌名");
    }
  }

  function startGame() {
    if (selected.length !== CUSTOM_HAND_SIZE) {
      setError(`需要恰好 ${CUSTOM_HAND_SIZE} 张牌，当前是 ${selected.length} 张`);
      return;
    }
    onStart([...selected]);
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="custom-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-hand-title"
      >
        <header className="dialog-header">
          <div>
            <p className="eyebrow">SET YOUR HAND</p>
            <h2 id="custom-hand-title">自定义起始手牌</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="关闭自定义手牌"
            autoFocus
          >
            ×
          </button>
        </header>

        <div className="dialog-section">
          <div className="section-heading">
            <span>点击牌面添加</span>
            <strong
              className={selected.length === CUSTOM_HAND_SIZE ? "ready-count" : ""}
            >
              已选 {selected.length} / {CUSTOM_HAND_SIZE}
            </strong>
          </div>
          <div className="tile-palette">
            {NUMERIC_TILE_GROUPS.map((group) => (
              <div className="palette-group" key={group.suit}>
                <span className="palette-label">{group.label}</span>
                <div className="palette-tiles">
                  {group.tiles.map((meta) => (
                    <button
                      type="button"
                      className="palette-tile"
                      key={meta.type}
                      onClick={() => addTile(meta.type)}
                      aria-label={`添加${meta.name}，当前${counts[meta.type]}张`}
                      disabled={counts[meta.type] >= 4}
                    >
                      <TileFace tile={meta.type} size="palette" />
                      {counts[meta.type] > 0 && (
                        <span className="palette-count">{counts[meta.type]}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dialog-section selected-section">
          <div className="section-heading">
            <span>你的起始手牌（最后一张视为刚摸到的牌）</span>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setSelected([]);
                setError("");
              }}
              disabled={selected.length === 0}
            >
              清空
            </button>
          </div>
          <div className="custom-selected-hand">
            {selected.length === 0 && (
              <span className="empty-hand-note">从上方牌库选牌，或粘贴牌名</span>
            )}
            {concealedEntries.map(({ tile, originalIndex }) => (
              <TileFace
                key={`${tile}-${originalIndex}`}
                tile={tile}
                size="palette"
                title={`移除${TILE_META[tile].name}`}
                onClick={() => removeTile(originalIndex)}
              />
            ))}
            {drawnEntry && (
              <>
                <span className="custom-draw-divider" aria-hidden="true" />
                <div className="custom-drawn-hand">
                  <span className="draw-label">摸</span>
                  <TileFace
                    key={`${drawnEntry.tile}-${drawnEntry.originalIndex}`}
                    tile={drawnEntry.tile}
                    size="palette"
                    title={`移除刚摸到的${TILE_META[drawnEntry.tile].name}`}
                    onClick={() => removeTile(drawnEntry.originalIndex)}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="dialog-section text-entry">
          <label htmlFor="tile-text">快速输入牌名</label>
          <div className="text-entry-row">
            <input
              id="tile-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="例如 123m456p789s1122z1z"
              spellCheck={false}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  applyText();
                }
              }}
            />
            <button type="button" className="secondary-button" onClick={applyText}>
              解析
            </button>
          </div>
          <p className="field-hint">
            支持 m/p/s/z 记法，也支持“1万 2万 东 南 白板”等中文牌名；最后录入的一张作为摸牌。
          </p>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <footer className="dialog-actions">
          <button type="button" className="ghost-button" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={startGame}
            disabled={selected.length !== CUSTOM_HAND_SIZE}
          >
            用这手牌开始
          </button>
        </footer>
      </section>
    </div>
  );
}
