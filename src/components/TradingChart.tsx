import { useMemo, useState } from "react";
import { useGameStore } from "../store/gameStore";

const MIN_VISIBLE_CANDLES = 6;
const MAX_VISIBLE_CANDLES = 120;
const TIMEFRAMES = [
  { label: "6H", candles: 6 },
  { label: "12H", candles: 12 },
  { label: "1D", candles: 24 },
  { label: "2D", candles: 48 },
  { label: "3D", candles: 72 },
  { label: "5D", candles: 120 },
] as const;

function formatGameHour(candleId: number) {
  const hour = ((candleId % 24) + 24) % 24;
  return `${hour.toString().padStart(2, "0")}:00`;
}

export function TradingChart() {
  const [visibleCount, setVisibleCount] = useState(24);
  const [activeTimeframe, setActiveTimeframe] = useState("1D");
  const allCandles = useGameStore((s) => (s.candles?.length ? s.candles : [{ id: 0, open: 100, high: 100, low: 100, close: 100 }]));
  const assetName = useGameStore((s) => s.assetName);
  const candles = useMemo(() => allCandles.slice(-visibleCount), [allCandles, visibleCount]);
  const tradeMarkers = useGameStore((s) => s.tradeMarkers ?? []);
  const currentPrice = useGameStore((s) => s.currentPrice);
  const { min, max, plotCandles, plotMarkers } = useMemo(() => {
    const lows = candles.map((c) => c.low);
    const highs = candles.map((c) => c.high);
    const rawMin = Math.min(...lows);
    const rawMax = Math.max(...highs);
    const rawRange = Math.max(rawMax - rawMin, 1);
    const padding = rawRange * 0.14;
    const min = rawMin - padding;
    const max = rawMax + padding;
    const range = Math.max(max - min, 1);
    const top = 8;
    const bottom = 92;
    const span = bottom - top;
    const mapY = (value: number) => top + (1 - (value - min) / range) * span;

    const plotCandles = candles.map((candle, idx) => {
      const step = 100 / Math.max(candles.length, 1);
      const centerX = idx * step + step / 2;
      const wickTop = mapY(candle.high);
      const wickBottom = mapY(candle.low);
      const bodyTopPrice = Math.max(candle.open, candle.close);
      const bodyBottomPrice = Math.min(candle.open, candle.close);
      const bodyTop = mapY(bodyTopPrice);
      const bodyBottom = mapY(bodyBottomPrice);
      return { centerX, wickTop, wickBottom, bodyTop, bodyBottom, up: candle.close >= candle.open, step };
    });
    const plotMarkers = tradeMarkers
      .map((marker) => {
        const candle = plotCandles.find((_, idx) => candles[idx]?.id === marker.candleId);
        if (!candle) return undefined;
        const offset = marker.kind === "open" ? (marker.side === "long" ? -4 : 4) : 0;
        const y = mapY(marker.price) + offset;
        return {
          ...marker,
          x: candle.centerX,
          y: Math.min(94, Math.max(6, y)),
        };
      })
      .filter((marker): marker is NonNullable<typeof marker> => Boolean(marker));
    return { min, max, plotCandles, plotMarkers };
  }, [candles, tradeMarkers]);
  const prevClose = candles[candles.length - 2]?.close ?? currentPrice;
  const delta = currentPrice - prevClose;
  const deltaPct = (delta / prevClose) * 100;
  const levels = Array.from({ length: 6 }, (_, i) => max - ((max - min) * i) / 5);
  const xAxisLabels = useMemo(() => {
    if (candles.length === 0) return [];
    const labelCount = Math.min(7, candles.length);
    return Array.from({ length: labelCount }, (_, idx) => {
      const candleIndex = Math.round((idx / Math.max(labelCount - 1, 1)) * (candles.length - 1));
      const candle = candles[candleIndex];
      const left = candles.length === 1 ? 0 : (candleIndex / (candles.length - 1)) * 100;
      return {
        id: `${candle.id}-${idx}`,
        left,
        label: formatGameHour(candle.id),
      };
    });
  }, [candles]);
  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    setVisibleCount((current) => {
      const direction = event.deltaY > 0 ? 1 : -1;
      const next = current + direction * 4;
      return Math.min(MAX_VISIBLE_CANDLES, Math.max(MIN_VISIBLE_CANDLES, next));
    });
    setActiveTimeframe("CUSTOM");
  };

  return (
    <div className="panel chart-panel">
      <div className="chart-header">
        <div>
          <p className="asset-label">ASSET: {assetName}</p>
          <span>LIVE CHART</span>
        </div>
        <div className="tf-group">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.label}
              type="button"
              className={`tf-btn ${activeTimeframe === tf.label ? "active" : ""}`}
              onClick={() => {
                setActiveTimeframe(tf.label);
                setVisibleCount(tf.candles);
              }}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-area" onWheel={handleWheel}>
        <div className={`price-badge overlay ${delta >= 0 ? "positive" : "negative"}`}>
          <strong>{currentPrice.toFixed(2)}</strong>
          <small>
            {delta >= 0 ? "+" : ""}
            {delta.toFixed(2)} ({deltaPct.toFixed(2)}%)
          </small>
        </div>
        <svg viewBox="0 0 100 100" className="chart-svg" preserveAspectRatio="none">
        {Array.from({ length: 7 }).map((_, i) => (
          <line key={`h-${i}`} x1={0} x2={100} y1={i * (100 / 6)} y2={i * (100 / 6)} className="grid-line" />
        ))}
        {Array.from({ length: 13 }).map((_, i) => (
          <line key={`v-${i}`} y1={0} y2={100} x1={i * (100 / 12)} x2={i * (100 / 12)} className="grid-line" />
        ))}
          {plotCandles.map((c, idx) => (
          <g key={idx}>
            <line
              x1={c.centerX}
              x2={c.centerX}
              y1={c.wickTop}
              y2={c.wickBottom}
              className={c.up ? "candle-wick-up" : "candle-wick-down"}
            />
            <rect
              x={c.centerX - c.step * 0.3}
              y={Math.min(c.bodyTop, c.bodyBottom)}
              width={c.step * 0.6}
              height={Math.max(Math.abs(c.bodyBottom - c.bodyTop), 0.8)}
              className={c.up ? "candle-up" : "candle-down"}
            />
          </g>
        ))}
        </svg>
        <div className="marker-layer">
          {plotMarkers.map((marker) => (
            <div
              key={marker.id}
              className={`trade-marker ${marker.kind} ${marker.side}`}
              style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
            >
              {marker.kind === "open" ? (marker.side === "long" ? "B" : "S") : marker.kind === "close" ? "C" : "X"}
            </div>
          ))}
        </div>
        <div className="y-axis">
          {levels.map((level) => (
            <span key={level}>{level.toFixed(0)}</span>
          ))}
        </div>
      </div>
      <div className="x-axis">
        {xAxisLabels.map((tick) => (
          <span key={tick.id} style={{ left: `${tick.left}%` }}>
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}
