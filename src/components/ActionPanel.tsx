import { useState } from "react";
import { useGameStore } from "../store/gameStore";
import type { PositionSide } from "../engine/trading";

export function ActionPanel() {
  const [leverage, setLeverage] = useState(2);
  const [margin, setMargin] = useState(1000);
  const openPosition = useGameStore((s) => s.openPosition);
  const closePosition = useGameStore((s) => s.closePosition);
  const balance = useGameStore((s) => s.balance);
  const position = useGameStore((s) => s.position);
  const hasPosition = Boolean(position);
  const activeSide = position?.side;
  const regime = useGameStore((s) => s.regime);

  const bullPct = regime === "uptrend" ? 67 : regime === "downtrend" ? 36 : regime === "volatile" ? 48 : 54;
  const bearPct = 100 - bullPct;

  const handleOpen = (side: PositionSide) => {
    const safeLeverage = Math.min(300, Math.max(1, leverage));
    setLeverage(safeLeverage);
    openPosition(side, safeLeverage, Math.min(margin, balance));
  };

  return (
    <div className={`trade-deck ${activeSide ? `holding-${activeSide}` : ""}`}>
      <div className="sentiment-box">
        <span>MARKET SENTIMENT</span>
        <div className="sentiment-bar">
          <div className="bull" style={{ width: `${bullPct}%` }} />
          <div className="bear" style={{ width: `${bearPct}%` }} />
        </div>
        <div className="sentiment-values">
          <strong className="positive">{bullPct}%</strong>
          <strong className="negative">{bearPct}%</strong>
        </div>
      </div>

      <button
        type="button"
        className={`trade-btn long ${activeSide === "long" ? "is-active" : ""} ${
          activeSide === "short" ? "is-muted" : ""
        }`}
        onClick={() => handleOpen("long")}
        disabled={hasPosition}
      >
        <span className="trade-main">LONG</span>
        <small>PROFIT IF PRICE GOES UP</small>
      </button>

      <button
        type="button"
        className={`trade-btn close ${hasPosition ? "is-armed" : ""}`}
        onClick={closePosition}
        disabled={!hasPosition}
      >
        <span className="trade-main">CLOSE POSITION</span>
        <small>TAKE PROFIT / CUT LOSS</small>
      </button>

      <button
        type="button"
        className={`trade-btn short ${activeSide === "short" ? "is-active" : ""} ${
          activeSide === "long" ? "is-muted" : ""
        }`}
        onClick={() => handleOpen("short")}
        disabled={hasPosition}
      >
        <span className="trade-main">SHORT</span>
        <small>PROFIT IF PRICE GOES DOWN</small>
      </button>

      <div className="trade-inputs">
        <label>
          Leverage
          <input
            type="number"
            min={1}
            max={300}
            step={1}
            value={leverage}
            onBlur={() => setLeverage((value) => Math.min(300, Math.max(1, value || 1)))}
            onChange={(e) => setLeverage(Number(e.target.value))}
          />
        </label>
        <label>
          Margin
          <input
            type="number"
            min={100}
            max={Math.max(balance, 100)}
            step={100}
            value={margin}
            onChange={(e) => setMargin(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
