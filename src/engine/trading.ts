export type PositionSide = "long" | "short";

export type Position = {
  side: PositionSide;
  entryPrice: number;
  leverage: number;
  margin: number;
  size: number;
};

export type TradeHistory = {
  id: string;
  side: PositionSide;
  leverage: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  liquidated: boolean;
  timestamp: number;
};

export function calcPnl(position: Position, currentPrice: number): number {
  if (position.side === "long") {
    return position.size * ((currentPrice - position.entryPrice) / position.entryPrice);
  }
  return position.size * ((position.entryPrice - currentPrice) / position.entryPrice);
}

export function shouldLiquidate(position: Position, unrealizedPnl: number): boolean {
  return unrealizedPnl <= -position.margin * 0.9;
}
