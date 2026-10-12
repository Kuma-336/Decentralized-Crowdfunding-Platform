import { formatUnits } from "ethers";

export function shortenAddress(address: string, width = 6): string {
  if (!address) return "";
  return `${address.slice(0, width)}...${address.slice(-4)}`;
}

export function formatTokenAmount(
  amount: bigint,
  decimals: number,
  maxFractionDigits = 4
): string {
  const formatted = formatUnits(amount, decimals);
  const value = Number(formatted);
  if (Number.isNaN(value)) return formatted;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatTimestamp(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString();
}
