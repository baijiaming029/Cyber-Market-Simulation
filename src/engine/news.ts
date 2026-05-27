const HEADLINES = [
  "[NEWS] AI chip demand surges",
  "[ALERT] Whale activity detected",
  "[RUMOR] Exchange instability reported",
  "[NEWS] Treasury signal shocks market",
  "[ALERT] Volatility cluster forming",
];

export function randomNews(): string {
  return HEADLINES[Math.floor(Math.random() * HEADLINES.length)] ?? HEADLINES[0];
}
