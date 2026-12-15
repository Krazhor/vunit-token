export const SUPPLY = 10_000_000_000_000n;
export const INITIAL_VUNIT = 1_000_000_000_000n;
export const INITIAL_USDC = 100_000_000n;
export function units(value: string, decimals: number): bigint {
  if (!/^\d+(\.\d+)?$/.test(value)) throw new Error('Expected unsigned decimal string');
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > decimals) throw new Error('Too many decimal places');
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0') || '0');
}
export function format(value: bigint, decimals: number): string {
  const s = value.toString().padStart(decimals + 1, '0');
  return decimals ? `${s.slice(0, -decimals)}.${s.slice(-decimals)}` : s;
}
export function quote(input: bigint, reserveIn: bigint, reserveOut: bigint, feeRate: bigint, slippageBps: bigint) {
  if (input <= 0n || reserveIn <= 0n || reserveOut <= 0n || feeRate < 0n || feeRate >= 1_000_000n || slippageBps < 0n || slippageBps > 10_000n) throw new Error('Invalid quote parameters');
  const fee = (input * feeRate + 999_999n) / 1_000_000n;
  const net = input - fee;
  const output = reserveOut * net / (reserveIn + net);
  return { input, fee, output, minimumOutput: output * (10_000n - slippageBps) / 10_000n,
    priceImpactBps: 10_000n - output * reserveIn * 10_000n / (input * reserveOut) };
}
