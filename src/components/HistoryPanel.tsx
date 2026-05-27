import { useMemo } from "react";
import { useGameStore } from "../store/gameStore";

export function HistoryPanel() {
  const history = useGameStore((s) => s.history);

  const stats = useMemo(() => {
    const total = history.length;
    const wins = history.filter((h) => h.pnl > 0).length;
    const losses = total - wins;
    const liquidations = history.filter((h) => h.liquidated).length;
    const best = history.reduce((acc, item) => Math.max(acc, item.pnl), 0);
    const worst = history.reduce((acc, item) => Math.min(acc, item.pnl), 0);
    return { total, wins, losses, liquidations, best, worst };
  }, [history]);

  return (
    <section className="history-layout">
      <div className="panel">
        <span>STATISTICS</span>
        <p>Total trades: {stats.total}</p>
        <p>Wins / Losses: {stats.wins} / {stats.losses}</p>
        <p>Liquidations: {stats.liquidations}</p>
        <p>Best trade: ${stats.best.toFixed(2)}</p>
        <p>Worst trade: ${stats.worst.toFixed(2)}</p>
      </div>
      <div className="panel">
        <span>TRADE HISTORY</span>
        <div className="history-list">
          {history.length === 0 ? <p>No trade history yet.</p> : null}
          {history.map((item) => (
            <div key={item.id} className="history-row">
              <strong>{item.side.toUpperCase()}</strong>
              <span>{item.leverage}x</span>
              <span>${item.entryPrice.toFixed(2)} → ${item.exitPrice.toFixed(2)}</span>
              <span className={item.pnl >= 0 ? "positive" : "negative"}>${item.pnl.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
