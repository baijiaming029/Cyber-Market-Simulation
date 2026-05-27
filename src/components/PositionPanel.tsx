import { calcPnl } from "../engine/trading";
import { useGameStore } from "../store/gameStore";

export function PositionPanel() {
  const position = useGameStore((s) => s.position);
  const currentPrice = useGameStore((s) => s.currentPrice);

  if (!position) {
    return (
      <div className="panel">
        <span>POSITION</span>
        <p>No open position</p>
      </div>
    );
  }

  const pnl = calcPnl(position, currentPrice);
  const liquidationGap = position.margin * 0.9 + pnl;

  return (
    <div className="panel">
      <span>POSITION</span>
      <p>SIDE: {position.side.toUpperCase()}</p>
      <p>ENTRY: ${position.entryPrice.toFixed(2)}</p>
      <p>SIZE: ${position.size.toFixed(2)}</p>
      <p>LEV: {position.leverage}x</p>
      <p className={pnl >= 0 ? "positive" : "negative"}>PNL: ${pnl.toFixed(2)}</p>
      <p>LIQ BUFFER: ${liquidationGap.toFixed(2)}</p>
    </div>
  );
}
