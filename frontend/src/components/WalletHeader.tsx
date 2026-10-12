import { shortenAddress } from "@/lib/format";

type WalletHeaderProps = {
  account: string;
  chainId: number | null;
  daoAddress: string;
  tokenAddress: string;
  isConnecting: boolean;
  isMetaMaskInstalled: boolean;
  onConnect: () => Promise<void> | void;
  onDisconnect: () => void;
  onRefresh: () => Promise<void> | void;
};

export function WalletHeader({
  account,
  chainId,
  daoAddress,
  tokenAddress,
  isConnecting,
  isMetaMaskInstalled,
  onConnect,
  onDisconnect,
  onRefresh,
}: WalletHeaderProps) {
  const isConnected = Boolean(account);
  const walletLabel = isConnected
    ? `${shortenAddress(account)} (Chain ${chainId ?? "-"})`
    : "Not connected";

  return (
    <header className="rounded-3xl border border-cyan-200/20 bg-cyan-950/30 p-6 backdrop-blur">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80">
            DAO Crowdfunding dApp
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-cyan-50">
            Community Treasury Console
          </h1>
          <p className="mt-2 text-sm text-cyan-100/80">Wallet: {walletLabel}</p>
        </div>
        <div className="flex gap-3">
          {isConnected ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="rounded-xl border border-cyan-200/40 px-4 py-2 text-sm font-medium text-cyan-50 hover:bg-cyan-900/60"
            >
              Disconnect
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onConnect()}
              disabled={isConnecting || !isMetaMaskInstalled}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isConnecting ? "Connecting..." : "Connect MetaMask"}
            </button>
          )}
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="rounded-xl border border-cyan-200/40 px-4 py-2 text-sm font-medium text-cyan-50 hover:bg-cyan-900/60"
          >
            Refresh
          </button>
        </div>
      </div>
      <p className="mt-4 text-xs text-cyan-100/70">
        DAO Contract: {daoAddress}
        <br />
        Token Contract: {tokenAddress}
      </p>
    </header>
  );
}
