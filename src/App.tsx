import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { TradingChart } from "./components/TradingChart";
import { ActionPanel } from "./components/ActionPanel";
import { PositionPanel } from "./components/PositionPanel";
import { HistoryPanel } from "./components/HistoryPanel";
import { useGameStore } from "./store/gameStore";
import backgroundTokyo from "../picture/Background_Tokyo.png";

const speeds = [300, 150] as const;

function App() {
  const [tab, setTab] = useState<"terminal" | "history">("terminal");
  const [speedIndex, setSpeedIndex] = useState<0 | 1 | 2>(1);
  const [showResetConfig, setShowResetConfig] = useState(false);
  const tickMarket = useGameStore((s) => s.tickMarket);
  const resetSession = useGameStore((s) => s.resetSession);
  const isLiquidated = useGameStore((s) => s.isLiquidated);
  const assetName = useGameStore((s) => s.assetName);
  const initialBalance = useGameStore((s) => s.initialBalance);
  const targetBalance = useGameStore((s) => s.targetBalance);
  const balance = useGameStore((s) => s.balance);
  const equity = useGameStore((s) => s.equity);
  const regime = useGameStore((s) => s.regime);
  const currentPrice = useGameStore((s) => s.currentPrice);

  useEffect(() => {
    if (speedIndex === 0) return;
    const timer = window.setInterval(() => tickMarket(), speeds[speedIndex - 1]);
    return () => window.clearInterval(timer);
  }, [tickMarket, speedIndex]);

  const [draftAsset, setDraftAsset] = useState(assetName);
  const [draftInitialBalance, setDraftInitialBalance] = useState(initialBalance);
  const [draftTargetBalance, setDraftTargetBalance] = useState(targetBalance);

  const openResetConfig = () => {
    setDraftAsset(assetName);
    setDraftInitialBalance(initialBalance);
    setDraftTargetBalance(targetBalance);
    setShowResetConfig(true);
  };

  const confirmReset = () => {
    resetSession({
      assetName: draftAsset,
      initialBalance: draftInitialBalance,
      targetBalance: draftTargetBalance,
    });
    setShowResetConfig(false);
  };

  const canWin = useMemo(() => balance >= targetBalance, [balance, targetBalance]);
  const resetConfigModal = showResetConfig ? (
    <div className="modal-backdrop">
      <div className="panel reset-modal">
        <span>NEW SESSION</span>
        <label>
          Asset
          <input value={draftAsset} onChange={(e) => setDraftAsset(e.target.value)} />
        </label>
        <label>
          Initial Balance
          <input
            type="number"
            min={100}
            step={100}
            value={draftInitialBalance}
            onChange={(e) => setDraftInitialBalance(Number(e.target.value))}
          />
        </label>
        <label>
          Target Balance
          <input
            type="number"
            min={draftInitialBalance + 1}
            step={100}
            value={draftTargetBalance}
            onChange={(e) => setDraftTargetBalance(Number(e.target.value))}
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={() => setShowResetConfig(false)}>
            CANCEL
          </button>
          <button type="button" className="btn btn-long" onClick={confirmReset}>
            START
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (isLiquidated) {
    return (
      <main className="app liquidation-screen">
        <h1>LIQUIDATED</h1>
        <p>Margin collateral exhausted. Session terminated.</p>
        <button type="button" className="btn btn-danger" onClick={openResetConfig}>
          RESET SESSION
        </button>
        {resetConfigModal}
      </main>
    );
  }

  return (
    <main className="app" style={{ "--scene-bg": `url(${backgroundTokyo})` } as CSSProperties}>
      <header className="topbar">
        <h1>CYBER MARKET TERMINAL</h1>
        <div className="topbar-controls">
          <button type="button" className="btn" onClick={() => setTab("terminal")}>
            TERMINAL
          </button>
          <button type="button" className="btn" onClick={() => setTab("history")}>
            HISTORY
          </button>
          <button type="button" className="btn" onClick={openResetConfig}>
            RESET
          </button>
        </div>
      </header>

      <section className="hud-row">
        <div className="hud-item"><span>ASSET</span><strong>{assetName}</strong></div>
        <div className="hud-item"><span>BALANCE</span><strong>${balance.toFixed(2)}</strong></div>
        <div className="hud-item"><span>EQUITY</span><strong>${equity.toFixed(2)}</strong></div>
        <div className="hud-item"><span>PRICE</span><strong>${currentPrice.toFixed(2)}</strong></div>
        <div className="hud-item"><span>TARGET</span><strong>${targetBalance.toFixed(2)}</strong></div>
        <div className="hud-item"><span>REGIME</span><strong>{regime.toUpperCase()}</strong></div>
      </section>

      {canWin ? <div className="win-banner">TARGET HIT: ${targetBalance.toFixed(2)}</div> : null}

      {tab === "terminal" ? (
        <section className="terminal-layout">
          <div className="terminal-main">
            <TradingChart />
            <ActionPanel />
          </div>
          <aside className="terminal-side">
            <PositionPanel />
            <div className="panel speed-panel">
              <span>MARKET SPEED</span>
              <div className="speed-buttons">
                {["PAUSE", "x1", "x2"].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    className={`btn speed-btn ${speedIndex === idx ? "is-active" : ""} ${label === "x2" ? "is-fast" : ""}`}
                    onClick={() => setSpeedIndex(idx as 0 | 1 | 2)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </section>
      ) : (
        <HistoryPanel />
      )}

      {resetConfigModal}
    </main>
  );
}

export default App;
