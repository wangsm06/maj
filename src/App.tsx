import { useEffect, useMemo, useRef, useState } from "react";
import { CustomHandDialog } from "./components/CustomHandDialog";
import { EffectiveTileList } from "./components/EffectiveTileList";
import { TileFace } from "./components/TileFace";
import { analyzeDiscards, type DiscardAnalysis } from "./game/evaluate";
import {
  changeGameMode,
  createCustomGame,
  createRandomGame,
  declareConcealedKan,
  discardTile,
  getKanOptions,
  type GameMode,
  type GameState,
} from "./game/game";
import {
  formatTileNames,
  tileName,
  type TileType,
} from "./game/tiles";

type TileSelection = {
  source: "hand" | "drawn";
  handIndex?: number;
  tile: TileType;
};

function River({ tiles }: { tiles: TileType[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [tiles.length]);

  return (
    <div className="river-scroll" ref={scrollRef} tabIndex={0}>
      {tiles.length === 0 ? (
        <p className="river-empty">第一张切牌会出现在这里</p>
      ) : (
        <div className="river-tiles" aria-label="你的牌河">
          {tiles.map((tile, index) => (
            <TileFace
              key={`${index}-${tile}`}
              tile={tile}
              size="river"
              className={index === tiles.length - 1 ? "latest-discard" : ""}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function WallDisplay({ count }: { count: number }) {
  const visibleBacks = Math.min(9, Math.max(1, Math.ceil(count / 14)));
  return (
    <div className="wall-display" aria-label={`牌山剩余 ${count} 张`}>
      <div className="wall-label">
        <span>牌山</span>
        <strong>{count}</strong>
        <small>张</small>
      </div>
      <div className="wall-stack" aria-hidden="true">
        {Array.from({ length: visibleBacks }, (_, index) => (
          <TileFace key={index} back size="mini" />
        ))}
      </div>
    </div>
  );
}

function HintPanel({
  analysis,
  selectedEvaluation,
}: {
  analysis: DiscardAnalysis | null;
  selectedEvaluation: DiscardAnalysis["candidates"][number] | null;
}) {
  if (!analysis) {
    return null;
  }

  const bestCandidates = analysis.candidates.filter((candidate) => candidate.isBest);

  return (
    <section className="coach-panel hint-panel" aria-live="polite">
      <div className="coach-heading">
        <div>
          <span className="eyebrow">牌效提示</span>
          <strong>
            建议切
            {analysis.bestDiscards.length > 1 ? "（并列最优）" : ""}
          </strong>
        </div>
        <div className="coach-metric">
          <strong>{analysis.bestTotal}</strong>
          <span>枚有效进张</span>
        </div>
      </div>

      <div className="best-discard-row">
        {analysis.bestDiscards.map((tile) => (
          <span className="best-discard" key={tile}>
            <TileFace tile={tile} size="mini" />
            <span>{tileName(tile)}</span>
          </span>
        ))}
      </div>

      {selectedEvaluation && (
        <div className="selected-cut-panel">
          <div className="selected-cut-heading">
            <div>
              <span className="eyebrow">当前选择</span>
              <strong>当前切法的具体进张</strong>
            </div>
            <span className="selected-cut-total">
              {selectedEvaluation.total} 枚
            </span>
          </div>
          <p className="selected-cut-meta">
            打 {tileName(selectedEvaluation.discard)} ·{" "}
            {selectedEvaluation.shanten} 向听
            {selectedEvaluation.isBest ? " · 并列最优" : ""}
          </p>
          <EffectiveTileList tiles={selectedEvaluation.effectiveTiles} />
        </div>
      )}

      <details className="tile-details">
        <summary>查看各最优切法的具体进张</summary>
        <div className="candidate-detail-list">
          {bestCandidates.map((candidate) => (
            <div className="candidate-detail" key={candidate.discard}>
              <p>
                打 <strong>{tileName(candidate.discard)}</strong>
                <span>{candidate.total} 枚</span>
              </p>
              <EffectiveTileList tiles={candidate.effectiveTiles} />
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

function TrainingFeedback({ game }: { game: GameState }) {
  const feedback = game.feedback;
  if (!feedback || game.mode !== "training") {
    return null;
  }

  const { actual, analysis } = feedback;
  const tied = actual.shanten === analysis.bestShanten && actual.total === analysis.bestTotal;
  const shantenGap = actual.shanten - analysis.bestShanten;
  const countGap = actual.total - analysis.bestTotal;
  const comparison = tied
    ? "与最优持平"
    : shantenGap > 0
      ? countGap > 0
        ? `进张多 ${countGap} 枚，但向听落后 ${shantenGap}`
        : `向听落后 ${shantenGap}`
      : countGap < 0
        ? `比最优少 ${Math.abs(countGap)} 枚`
        : "与最优同量";

  return (
    <section
      className={`coach-panel feedback-panel ${tied ? "is-tied" : ""}`}
      aria-live="polite"
    >
      <div className="feedback-summary">
        <div>
          <span className="eyebrow">上一手复盘</span>
          <p>
            本次打 <strong>{tileName(actual.discard)}</strong>
            <span className="summary-separator">·</span>
            {actual.total} 枚
            <span className="summary-separator">/</span>
            最优 {analysis.bestTotal} 枚
          </p>
        </div>
        <span className={`comparison-badge ${tied ? "good" : "behind"}`}>
          {comparison}
        </span>
      </div>

      <div className="feedback-best">
        <span>最优切法</span>
        <div className="best-discard-row">
          {analysis.bestDiscards.map((tile) => (
            <span className="best-discard" key={tile}>
              <TileFace tile={tile} size="mini" />
              <span>{tileName(tile)}</span>
            </span>
          ))}
        </div>
      </div>

      <details className="tile-details">
        <summary>展开本次与最优进张明细</summary>
        <div className="feedback-detail-grid">
          <div>
            <p className="detail-title">
              本次 · 打 {tileName(actual.discard)} · {actual.shanten} 向听
            </p>
            <EffectiveTileList tiles={actual.effectiveTiles} />
          </div>
          <div>
            <p className="detail-title">
              最优 · 打 {formatTileNames(analysis.bestDiscards)} · {analysis.bestShanten} 向听
            </p>
            <EffectiveTileList
              tiles={
                analysis.candidates.find((candidate) => candidate.isBest)?.effectiveTiles ?? []
              }
            />
          </div>
        </div>
      </details>
    </section>
  );
}

function TrainingPrompt() {
  return (
    <section className="training-prompt" aria-live="polite">
      <span className="training-dot" aria-hidden="true" />
      <div>
        <strong>训练模式</strong>
        <p>切牌前不显示牌效提示。左键可选中查看，右键切出后可看复盘。</p>
      </div>
    </section>
  );
}

function GameResult({
  game,
  onRandomGame,
  onCustomGame,
}: {
  game: GameState;
  onRandomGame: () => void;
  onCustomGame: () => void;
}) {
  if (game.outcome === "playing") {
    return null;
  }

  const won = game.outcome === "won";
  const finalHand = game.drawn === null ? game.hand : [...game.hand, game.drawn];

  return (
    <div className="result-backdrop">
      <section className={`result-card ${won ? "won" : "exhausted"}`} role="dialog" aria-modal="true">
        <span className="result-kicker">{won ? "STANDARD HAND" : "WALL EMPTY"}</span>
        <h2>{won ? "自摸" : "流局"}</h2>
        <p>
          {won
            ? "已经组成四面子一雀头。本练习不计役种与点数。"
            : "牌山已经摸完，本局没有和牌。换一手牌继续练习吧。"}
        </p>
        {won && (
          <>
            {game.kans.length > 0 && (
              <div className="result-kans">
                {game.kans.map((tile, index) => (
                  <span className="result-kan" key={`${index}-${tile}`}>
                    <span>暗杠</span>
                    {Array.from({ length: 4 }, (_, tileIndex) => (
                      <TileFace
                        key={tileIndex}
                        tile={tile}
                        size="mini"
                      />
                    ))}
                  </span>
                ))}
              </div>
            )}
            <div className="result-hand">
              {finalHand.map((tile, index) => (
                <TileFace key={`${index}-${tile}`} tile={tile} size="river" />
              ))}
            </div>
          </>
        )}
        <div className="result-actions">
          <button type="button" className="primary-button" onClick={onRandomGame}>
            随机再来一局
          </button>
          <button type="button" className="ghost-button" onClick={onCustomGame}>
            自定义手牌
          </button>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [game, setGame] = useState<GameState>(() => createRandomGame("hint"));
  const [customOpen, setCustomOpen] = useState(false);
  const [selection, setSelection] = useState<TileSelection | null>(null);

  const hintAnalysis = useMemo(() => {
    if (
      game.mode !== "hint" ||
      game.outcome !== "playing" ||
      game.drawn === null
    ) {
      return null;
    }
    return analyzeDiscards([...game.hand, game.drawn], game.river, {
      fixedMelds: game.kans.length,
      kanTypes: game.kans,
    });
  }, [
    game.drawn,
    game.hand,
    game.kans,
    game.mode,
    game.outcome,
    game.river,
  ]);

  const selectedEvaluation = useMemo(() => {
    if (!hintAnalysis || !selection) {
      return null;
    }
    return (
      hintAnalysis.candidates.find(
        (candidate) => candidate.discard === selection.tile,
      ) ?? null
    );
  }, [hintAnalysis, selection]);

  const kanOptions = useMemo(() => getKanOptions(game), [game]);

  const highlightedDiscards = useMemo(
    () => new Set(hintAnalysis?.bestDiscards ?? []),
    [hintAnalysis],
  );
  const canDiscard = game.outcome === "playing" && game.drawn !== null;

  function switchMode(mode: GameMode) {
    setGame((current) => changeGameMode(current, mode));
  }

  function startRandomGame() {
    setGame((current) => createRandomGame(current.mode));
    setSelection(null);
  }

  function startCustomGame(hand: TileType[]) {
    setGame((current) => createCustomGame(hand, current.mode));
    setSelection(null);
    setCustomOpen(false);
  }

  function playDiscard(source: "hand" | "drawn", handIndex?: number) {
    setGame((current) => discardTile(current, source, handIndex));
    setSelection(null);
  }

  function selectTile(
    tile: TileType,
    source: "hand" | "drawn",
    handIndex?: number,
  ) {
    if (!canDiscard) {
      return;
    }
    setSelection({ tile, source, handIndex });
  }

  function playKan(type: TileType) {
    setGame((current) => declareConcealedKan(current, type));
    setSelection(null);
  }

  return (
    <>
      <div className="app-shell">
        <header className="site-header">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <TileFace back size="palette" />
              <span />
            </div>
            <div>
              <p className="brand-overline">RIICHI EFFICIENCY TRAINER</p>
              <h1>
                立直牌效<span>练习场</span>
              </h1>
            </div>
          </div>

          <div className="header-controls">
            <div className="mode-switch" aria-label="练习模式">
              <button
                type="button"
                className={game.mode === "hint" ? "active" : ""}
                onClick={() => switchMode("hint")}
                aria-pressed={game.mode === "hint"}
              >
                提示模式
              </button>
              <button
                type="button"
                className={game.mode === "training" ? "active" : ""}
                onClick={() => switchMode("training")}
                aria-pressed={game.mode === "training"}
              >
                训练模式
              </button>
            </div>
            <button type="button" className="header-button" onClick={startRandomGame}>
              新局
            </button>
            <button
              type="button"
              className="header-button accent"
              onClick={() => setCustomOpen(true)}
            >
              自定义手牌
            </button>
          </div>
        </header>

        <main className="game-board">
          <div className="board-topbar">
            <div className="live-status">
              <span className="status-led" aria-hidden="true" />
              <div>
                <strong>
                  {game.outcome === "won"
                    ? "和牌"
                    : game.outcome === "exhausted"
                      ? "流局"
                      : game.mode === "hint"
                        ? "提示中"
                        : "训练中"}
                </strong>
                <span>
                  第 {Math.max(1, game.turn)} 巡 · 门清
                  {game.kans.length > 0 ? ` · 暗杠 ${game.kans.length}` : ""}
                </span>
              </div>
            </div>

            <div className="rule-notes">
              <span>无赤宝牌</span>
              <span>仅标准牌型</span>
              <span>支持暗杠</span>
              <span>不计点数</span>
            </div>

            <WallDisplay count={game.wall.length} />
          </div>

          <section className="table-surface" aria-label="单人麻将牌桌">
            <div className="table-center">
              <div className="river-panel">
                <div className="river-heading">
                  <span>我的牌河</span>
                  <small>{game.river.length} 张</small>
                </div>
                <River tiles={game.river} />
              </div>
              <div className="table-emblem" aria-hidden="true">
                <span>牌</span>
                <small>效</small>
              </div>
            </div>

            <div className="decision-area">
              {game.mode === "hint" && (
                <HintPanel
                  analysis={hintAnalysis}
                  selectedEvaluation={selectedEvaluation}
                />
              )}
              {game.mode === "training" && <TrainingFeedback game={game} />}
              {game.mode === "training" && !game.feedback && <TrainingPrompt />}
            </div>

            <section className="hand-panel" aria-label="你的手牌">
              {kanOptions.length > 0 && (
                <div className="kan-action-row" aria-label="可执行暗杠">
                  <span>可暗杠</span>
                  {kanOptions.map((tile) => (
                    <button
                      type="button"
                      className="kan-button"
                      key={tile}
                      onClick={() => playKan(tile)}
                    >
                      <TileFace tile={tile} size="mini" />
                      <span>杠 {tileName(tile)}</span>
                    </button>
                  ))}
                </div>
              )}

              {game.kans.length > 0 && (
                <div className="kan-meld-row" aria-label="已经完成的暗杠">
                  {game.kans.map((tile, index) => (
                    <span className="kan-meld" key={`${index}-${tile}`}>
                      <small>暗杠</small>
                      {Array.from({ length: 4 }, (_, tileIndex) => (
                        <TileFace key={tileIndex} tile={tile} size="mini" />
                      ))}
                    </span>
                  ))}
                </div>
              )}

              <div className="hand-heading">
                <div>
                  <span className="eyebrow">YOUR HAND</span>
                  <strong>你的手牌</strong>
                </div>
                <div className="hand-heading-actions">
                  <span className="hand-instruction">
                    {canDiscard
                      ? (
                          <>
                            <span className="desktop-input-hint">
                              左键选择查看 · 右键切出
                            </span>
                            <span className="touch-input-hint">
                              点按选择 · 用下方按钮切出
                            </span>
                          </>
                        )
                      : game.outcome === "playing"
                        ? "正在摸牌"
                        : "本局结束"}
                  </span>
                  {canDiscard && selection && (
                    <button
                      type="button"
                      className="discard-selected-button"
                      onClick={() =>
                        playDiscard(selection.source, selection.handIndex)
                      }
                    >
                      切出 {tileName(selection.tile)}
                    </button>
                  )}
                </div>
              </div>

              <div className="hand-strip">
                <div className="hand-base">
                  {game.hand.map((tile, index) => (
                    <TileFace
                      key={`${index}-${tile}`}
                      tile={tile}
                      highlighted={highlightedDiscards.has(tile)}
                      selected={
                        selection?.source === "hand" && selection.handIndex === index
                      }
                      onClick={() => selectTile(tile, "hand", index)}
                      onContextMenu={
                        canDiscard
                          ? (event) => {
                              event.preventDefault();
                              playDiscard("hand", index);
                            }
                          : undefined
                      }
                      disabled={!canDiscard}
                      title={`${tileName(tile)}，左键选择，右键切出`}
                    />
                  ))}
                </div>

                <span className="draw-divider" aria-hidden="true" />

                <div className="drawn-tile-wrap" key={game.turn}>
                  {game.drawn !== null ? (
                    <>
                      <span className="draw-label">摸</span>
                      <TileFace
                        tile={game.drawn}
                        highlighted={highlightedDiscards.has(game.drawn)}
                        selected={selection?.source === "drawn"}
                        onClick={() => selectTile(game.drawn as TileType, "drawn")}
                        onContextMenu={
                          canDiscard
                            ? (event) => {
                                event.preventDefault();
                                playDiscard("drawn");
                              }
                            : undefined
                        }
                        disabled={!canDiscard}
                        title={`刚摸到${tileName(game.drawn)}，左键选择，右键切出`}
                        className="drawn-tile"
                      />
                    </>
                  ) : (
                    <span className="draw-placeholder" aria-hidden="true" />
                  )}
                </div>
              </div>
            </section>
          </section>
        </main>

        <footer className="site-footer">
          <span>牌面视觉参考并取自 Tenhou 3 官方客户端</span>
          <a href="https://tenhou.net/3/" target="_blank" rel="noreferrer">
            天鳳 / Tenhou
          </a>
        </footer>
      </div>

      <CustomHandDialog
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        onStart={startCustomGame}
      />

      <GameResult
        game={game}
        onRandomGame={startRandomGame}
        onCustomGame={() => setCustomOpen(true)}
      />
    </>
  );
}
