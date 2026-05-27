export type MarketRegime = "calm" | "uptrend" | "downtrend" | "volatile";

type RegimeConfig = {
  drift: number;
  volatility: number;
  switchChance: number;
};

export const REGIMES: Record<MarketRegime, RegimeConfig> = {
  calm: { drift: 0, volatility: 0.2, switchChance: 0.03 },
  uptrend: { drift: 0.18, volatility: 0.35, switchChance: 0.04 },
  downtrend: { drift: -0.18, volatility: 0.35, switchChance: 0.04 },
  volatile: { drift: 0, volatility: 0.9, switchChance: 0.08 },
};

export function gaussianRandom() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function maybeSwitchRegime(current: MarketRegime): MarketRegime {
  if (Math.random() > REGIMES[current].switchChance) return current;
  const options = (Object.keys(REGIMES) as MarketRegime[]).filter((r) => r !== current);
  return options[Math.floor(Math.random() * options.length)] ?? current;
}

export function nextPrice(currentPrice: number, regime: MarketRegime): number {
  const cfg = REGIMES[regime];
  const priceChangePercent = cfg.drift + gaussianRandom() * cfg.volatility;
  const next = currentPrice * (1 + priceChangePercent / 100);
  return Math.max(1, next);
}
