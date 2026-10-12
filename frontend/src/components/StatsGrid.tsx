import { formatTokenAmount } from "@/lib/format";

type StatsGridProps = {
  tokenSymbol: string;
  tokenDecimals: number;
  tokenBalance: bigint;
  userShares: bigint;
  totalShares: bigint;
  totalContributed: bigint;
  reservedFunds: bigint;
};

export function StatsGrid({
  tokenSymbol,
  tokenDecimals,
  tokenBalance,
  userShares,
  totalShares,
  totalContributed,
  reservedFunds,
}: StatsGridProps) {
  return (
    <section className="grid gap-4 md:grid-cols-5">
      <StatCard
        label={`Wallet ${tokenSymbol}`}
        value={formatTokenAmount(tokenBalance, tokenDecimals)}
      />
      <StatCard
        label="My Shares"
        value={formatTokenAmount(userShares, tokenDecimals)}
      />
      <StatCard
        label="Total Shares"
        value={formatTokenAmount(totalShares, tokenDecimals)}
      />
      <StatCard
        label="Total Contributed"
        value={formatTokenAmount(totalContributed, tokenDecimals)}
      />
      <StatCard
        label="Reserved Funds"
        value={formatTokenAmount(reservedFunds, tokenDecimals)}
      />
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-cyan-200/20 bg-slate-900/60 p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-cyan-100/70">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-cyan-50">{value}</p>
    </article>
  );
}
