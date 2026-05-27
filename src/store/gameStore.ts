import { create } from "zustand";
import { persist } from "zustand/middleware";
import { maybeSwitchRegime, nextPrice } from "../engine/market";
import { randomNews } from "../engine/news";
import { calcPnl, shouldLiquidate } from "../engine/trading";
import type { MarketRegime } from "../engine/market";
import type { Position, PositionSide, TradeHistory } from "../engine/trading";

type GameStore = {
  assetName: string;
  initialBalance: number;
  targetBalance: number;
  balance: number;
  equity: number;
  currentPrice: number;
  regime: MarketRegime;
  priceHistory: number[];
  candles: Candle[];
  candleTickCount: number;
  candleSeq: number;
  tradeMarkers: TradeMarker[];
  position?: Position;
  history: TradeHistory[];
  newsFeed: string[];
  isLiquidated: boolean;
  openPosition: (side: PositionSide, leverage: number, margin: number) => void;
  closePosition: () => void;
  tickMarket: () => void;
  resetSession: (config?: ResetConfig) => void;
};

type ResetConfig = {
  assetName?: string;
  initialBalance?: number;
  targetBalance?: number;
};

type Candle = {
  id: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type TradeMarker = {
  id: string;
  kind: "open" | "close" | "liquidation";
  side: PositionSide;
  price: number;
  candleId: number;
};

type PersistedShape = Partial<
  Pick<
    GameStore,
    | "balance"
    | "equity"
    | "currentPrice"
    | "regime"
    | "priceHistory"
    | "candles"
    | "candleTickCount"
    | "candleSeq"
    | "tradeMarkers"
    | "position"
    | "history"
    | "newsFeed"
    | "isLiquidated"
    | "assetName"
    | "initialBalance"
    | "targetBalance"
  >
>;

function toNum(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeRegime(value: unknown): MarketRegime {
  return value === "uptrend" || value === "downtrend" || value === "volatile" || value === "calm" ? value : "calm";
}

function normalizeCandle(input: unknown, fallbackId = 0): Candle {
  const c = (input ?? {}) as Partial<Candle>;
  const id = toNum(c.id, fallbackId);
  const open = toNum(c.open, INITIAL_PRICE);
  const high = toNum(c.high, open);
  const low = toNum(c.low, open);
  const close = toNum(c.close, open);
  return { id, open, high, low, close };
}

function normalizeHistory(input: unknown): TradeHistory[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((h) => {
      const item = (h ?? {}) as Partial<TradeHistory>;
      const side = item.side === "short" ? "short" : "long";
      return {
        id: typeof item.id === "string" ? item.id : makeId(),
        side,
        leverage: toNum(item.leverage, 1),
        entryPrice: toNum(item.entryPrice, INITIAL_PRICE),
        exitPrice: toNum(item.exitPrice, INITIAL_PRICE),
        pnl: toNum(item.pnl, 0),
        liquidated: Boolean(item.liquidated),
        timestamp: toNum(item.timestamp, Date.now()),
      } satisfies TradeHistory;
    })
    .slice(0, 200);
}

function normalizePosition(input: unknown): Position | undefined {
  if (!input || typeof input !== "object") return undefined;
  const p = input as Partial<Position>;
  const side = p.side === "short" ? "short" : p.side === "long" ? "long" : undefined;
  if (!side) return undefined;
  const margin = toNum(p.margin, 0);
  const leverage = toNum(p.leverage, 1);
  const entryPrice = toNum(p.entryPrice, INITIAL_PRICE);
  const size = toNum(p.size, margin * leverage);
  if (margin <= 0 || leverage <= 0) return undefined;
  return { side, margin, leverage, entryPrice, size };
}

function normalizeTradeMarkers(input: unknown): TradeMarker[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((m) => {
      const marker = (m ?? {}) as Partial<TradeMarker>;
      const side = marker.side === "short" ? "short" : marker.side === "long" ? "long" : undefined;
      if (!side) return undefined;
      return {
        id: typeof marker.id === "string" ? marker.id : makeId(),
        kind: marker.kind === "close" || marker.kind === "liquidation" ? marker.kind : "open",
        side,
        price: toNum(marker.price, INITIAL_PRICE),
        candleId: toNum(marker.candleId, 0),
      } satisfies TradeMarker;
    })
    .filter((marker): marker is TradeMarker => Boolean(marker))
    .slice(-100);
}

function normalizePersisted(input: unknown): PersistedShape {
  const p = (input ?? {}) as PersistedShape;
  const normalizedCandles = Array.isArray(p.candles) ? p.candles.map(normalizeCandle).slice(-MAX_CANDLES) : baseState.candles;
  const normalizedNews =
    Array.isArray(p.newsFeed) && p.newsFeed.length
      ? p.newsFeed.filter((n): n is string => typeof n === "string").slice(0, 8)
      : baseState.newsFeed;

  return {
    assetName: typeof p.assetName === "string" && p.assetName.trim() ? p.assetName.trim() : baseState.assetName,
    initialBalance: toNum(p.initialBalance, INITIAL_BALANCE),
    targetBalance: toNum(p.targetBalance, TARGET_BALANCE),
    balance: toNum(p.balance, INITIAL_BALANCE),
    equity: toNum(p.equity, INITIAL_BALANCE),
    currentPrice: toNum(p.currentPrice, INITIAL_PRICE),
    regime: normalizeRegime(p.regime),
    priceHistory:
      Array.isArray(p.priceHistory) && p.priceHistory.length
        ? p.priceHistory.map((v) => toNum(v, INITIAL_PRICE)).slice(-120)
        : baseState.priceHistory,
    candles: normalizedCandles.length ? normalizedCandles : baseState.candles,
    candleTickCount: toNum(p.candleTickCount, 0),
    candleSeq: toNum(p.candleSeq, normalizedCandles.at(-1)?.id ?? baseState.candleSeq),
    tradeMarkers: normalizeTradeMarkers(p.tradeMarkers),
    position: normalizePosition(p.position),
    history: normalizeHistory(p.history),
    newsFeed: normalizedNews,
    isLiquidated: Boolean(p.isLiquidated),
  };
}

const INITIAL_BALANCE = 10000;
const TARGET_BALANCE = 20000;
const INITIAL_PRICE = 100;
const MAX_CANDLES = 120;

function createBaseState(config: ResetConfig = {}) {
  const initialBalance = Math.max(100, toNum(config.initialBalance, INITIAL_BALANCE));
  const targetBalance = Math.max(initialBalance + 1, toNum(config.targetBalance, TARGET_BALANCE));
  const assetName = typeof config.assetName === "string" && config.assetName.trim() ? config.assetName.trim() : "NEOX / USD";

  return {
  assetName,
  initialBalance,
  targetBalance,
  balance: initialBalance,
  equity: initialBalance,
  currentPrice: INITIAL_PRICE,
  regime: "calm" as MarketRegime,
  priceHistory: Array.from({ length: 24 }, () => INITIAL_PRICE),
  candles: Array.from({ length: 24 }, (_, idx) => ({
    id: idx,
    open: INITIAL_PRICE,
    high: INITIAL_PRICE,
    low: INITIAL_PRICE,
    close: INITIAL_PRICE,
  })),
  candleTickCount: 0,
  candleSeq: 23,
  tradeMarkers: [] as TradeMarker[],
  position: undefined,
  history: [] as TradeHistory[],
  newsFeed: ["[BOOT] Terminal initialized"],
  isLiquidated: false,
};
}

const baseState = createBaseState();

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...baseState,
      openPosition: (side, leverage, margin) => {
        const state = get();
        if (state.position || margin <= 0 || margin > state.balance) return;
        const safeLeverage = Math.min(300, Math.max(1, leverage));
        const size = margin * safeLeverage;
        const lastCandle = state.candles.at(-1);
        const candleId = lastCandle?.id ?? state.candleSeq;
        set({
          position: {
            side,
            leverage: safeLeverage,
            margin,
            entryPrice: state.currentPrice,
            size,
          },
          balance: state.balance - margin,
          tradeMarkers: [
            ...(state.tradeMarkers ?? []),
            {
              id: makeId(),
              kind: "open",
              side,
              price: state.currentPrice,
              candleId,
            } satisfies TradeMarker,
          ].slice(-100),
        });
      },
      closePosition: () => {
        const state = get();
        if (!state.position) return;
        const safeHistory = state.history ?? [];
        const safeNews = state.newsFeed ?? baseState.newsFeed;
        const lastCandle = state.candles.at(-1);
        const candleId = lastCandle?.id ?? state.candleSeq;
        const pnl = calcPnl(state.position, state.currentPrice);
        const realized = state.position.margin + pnl;
        const nextBalance = Math.max(0, state.balance + realized);
        set({
          position: undefined,
          balance: nextBalance,
          equity: nextBalance,
          tradeMarkers: [
            ...(state.tradeMarkers ?? []),
            {
              id: makeId(),
              kind: "close",
              side: state.position.side,
              price: state.currentPrice,
              candleId,
            } satisfies TradeMarker,
          ].slice(-100),
          history: [
            {
              id: makeId(),
              side: state.position.side,
              leverage: state.position.leverage,
              entryPrice: state.position.entryPrice,
              exitPrice: state.currentPrice,
              pnl,
              liquidated: false,
              timestamp: Date.now(),
            },
            ...safeHistory,
          ],
          newsFeed: [randomNews(), ...safeNews].slice(0, 8),
        });
      },
      tickMarket: () => {
        const state = get();
        const regime = maybeSwitchRegime(state.regime);
        const currentPrice = nextPrice(state.currentPrice, regime);
        const safePriceHistory = state.priceHistory?.length ? state.priceHistory : baseState.priceHistory;
        const safeCandles = state.candles?.length ? state.candles : baseState.candles;
        const safeHistory = state.history ?? [];
        const safeNews = state.newsFeed ?? baseState.newsFeed;
        const priceHistory = [...safePriceHistory, currentPrice].slice(-120);
        const candleSize = 4;
        const candles = [...safeCandles];
        let candleTickCount = state.candleTickCount + 1;
        let candleSeq = state.candleSeq ?? 0;
        const lastCandle = candles[candles.length - 1];

        if (!lastCandle || candleTickCount > candleSize) {
          candleSeq += 1;
          candles.push({
            id: candleSeq,
            open: state.currentPrice,
            high: currentPrice,
            low: currentPrice,
            close: currentPrice,
          });
          candleTickCount = 1;
        } else {
          lastCandle.high = Math.max(lastCandle.high, currentPrice);
          lastCandle.low = Math.min(lastCandle.low, currentPrice);
          lastCandle.close = currentPrice;
        }

        const nextCandles = candles.slice(-MAX_CANDLES);

        if (!state.position) {
          set({
            regime,
            currentPrice,
            priceHistory,
            candles: nextCandles,
            candleTickCount,
            candleSeq,
            equity: state.balance,
          });
          return;
        }

        const unrealizedPnl = calcPnl(state.position, currentPrice);
        const equity = state.balance + state.position.margin + unrealizedPnl;

        if (shouldLiquidate(state.position, unrealizedPnl)) {
          const nextBalance = Math.max(0, state.balance);
          const isGameOver = nextBalance <= 0;
          set({
            regime,
            currentPrice,
            priceHistory,
            candles: nextCandles,
            candleTickCount,
            candleSeq,
            balance: nextBalance,
            equity: nextBalance,
            position: undefined,
            isLiquidated: isGameOver,
            tradeMarkers: [
              ...(state.tradeMarkers ?? []),
              {
                id: makeId(),
                kind: "liquidation",
                side: state.position.side,
                price: currentPrice,
                candleId: nextCandles.at(-1)?.id ?? candleSeq,
              } satisfies TradeMarker,
            ].slice(-100),
            history: [
              {
                id: makeId(),
                side: state.position.side,
                leverage: state.position.leverage,
                entryPrice: state.position.entryPrice,
                exitPrice: currentPrice,
                pnl: -state.position.margin,
                liquidated: true,
                timestamp: Date.now(),
              },
              ...safeHistory,
            ],
            newsFeed: ["[CRITICAL] Forced liquidation triggered", ...safeNews].slice(0, 8),
          });
          return;
        }

        set({
          regime,
          currentPrice,
          priceHistory,
          candles: nextCandles,
          candleTickCount,
          candleSeq,
          equity,
        });
      },
      resetSession: (config) => set(createBaseState(config)),
    }),
    {
      name: "cyber-market-terminal-state-stable",
      version: 1,
      migrate: (persistedState) => normalizePersisted(persistedState),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...normalizePersisted(persistedState),
      }),
      partialize: (state) => ({
        balance: state.balance,
        equity: state.equity,
        currentPrice: state.currentPrice,
        regime: state.regime,
        priceHistory: state.priceHistory,
        candles: state.candles,
        candleTickCount: state.candleTickCount,
        candleSeq: state.candleSeq,
        tradeMarkers: state.tradeMarkers,
        assetName: state.assetName,
        initialBalance: state.initialBalance,
        targetBalance: state.targetBalance,
        position: state.position,
        history: state.history,
        newsFeed: state.newsFeed,
        isLiquidated: state.isLiquidated,
      }),
    },
  ),
);
