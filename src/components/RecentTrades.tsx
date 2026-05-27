import { useGameStore } from "../store/gameStore";

export function RecentTrades() {
  const history = useGameStore((s) => (s.history ?? []).slice(0, 6));

  return (
    <div className="panel recent-trades">
      <span>RECENT TRADES</span>
      {history.length === 0 ? <p>No closed trades yet</p> : null}
      {history.map((trade) => (
        <div key={trade.id} className="trade-row">
          <b className={trade.side === "long" ? "positive" : "negative"}>{trade.side.toUpperCase()}</b>
          <small>{trade.leverage}x</small>
          <small className={trade.pnl >= 0 ? "positive" : "negative"}>${trade.pnl.toFixed(2)}</small>
        </div>
      ))}
    </div>
  );
}
