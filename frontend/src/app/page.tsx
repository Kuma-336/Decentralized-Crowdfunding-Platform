"use client";

import { useEffect, useState } from "react";
import { ContributeForm } from "@/components/ContributeForm";
import { ProposalForm } from "@/components/ProposalForm";
import { ProposalList } from "@/components/ProposalList";
import { RageQuitPanel } from "@/components/RageQuitPanel";
import { StatsGrid } from "@/components/StatsGrid";
import { TxStatusBanner } from "@/components/TxStatusBanner";
import { WalletHeader } from "@/components/WalletHeader";
import { useDaoContracts } from "@/hooks/useDaoContracts";
import { useDaoRead } from "@/hooks/useDaoRead";
import { useDaoWrite } from "@/hooks/useDaoWrite";
import { useRageQuit } from "@/hooks/useRageQuit";
import { useWallet } from "@/hooks/useWallet";
import { DAO_CONTRACT_ADDRESS, TOKEN_CONTRACT_ADDRESS } from "@/lib/config";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

export default function Home() {
  const {
    account,
    chainId,
    connectWallet,
    disconnectWallet,
    provider,
    signer,
    isMetaMaskInstalled,
    isConnecting,
    error: walletError,
  } = useWallet();

  const hasAddressConfig =
    DAO_CONTRACT_ADDRESS.toLowerCase() !== ZERO_ADDRESS &&
    TOKEN_CONTRACT_ADDRESS.toLowerCase() !== ZERO_ADDRESS;

  const contracts = useDaoContracts({
    provider,
    signer,
    daoAddress: DAO_CONTRACT_ADDRESS,
    tokenAddress: TOKEN_CONTRACT_ADDRESS,
  });

  const daoRead = useDaoRead({
    daoRead: contracts.daoRead,
    tokenRead: contracts.tokenRead,
    account,
    enabled: contracts.isReady,
  });

  const daoWrite = useDaoWrite({
    daoWrite: contracts.daoWrite,
    tokenWrite: contracts.tokenWrite,
    daoAddress: DAO_CONTRACT_ADDRESS,
    account,
    signer,
    tokenDecimals: daoRead.tokenDecimals,
    onSuccess: daoRead.loadDashboard,
  });

  const rageQuit = useRageQuit({
    daoRead: contracts.daoRead,
    daoWrite: contracts.daoWrite,
    account,
    tokenDecimals: daoRead.tokenDecimals,
    onSuccess: daoRead.loadDashboard,
  });
  const {
    canRageQuit,
    isPreviewLoading,
    previewPayout,
    previewAvailableTreasury,
    refreshCanRageQuit,
    preview,
    rageQuit: submitRageQuit,
    isSubmitting: isRageSubmitting,
    statusMessage: rageStatusMessage,
    successMessage: rageSuccessMessage,
    error: rageError,
    clearMessages: clearRageMessages,
  } = rageQuit;

  const [currentTimestamp, setCurrentTimestamp] = useState(0);

  useEffect(() => {
    const boot = setTimeout(() => {
      setCurrentTimestamp(Math.floor(Date.now() / 1000));
    }, 0);
    const timer = setInterval(() => {
      setCurrentTimestamp(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => {
      clearTimeout(boot);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!contracts.isReady || !account) return;
    const timer = setTimeout(() => {
      void refreshCanRageQuit();
    }, 0);
    return () => clearTimeout(timer);
  }, [contracts.isReady, account, refreshCanRageQuit]);

  const isConnected = Boolean(account);
  const isBusy = daoWrite.isSubmitting || isRageSubmitting;

  const refreshAll = async () => {
    await daoRead.loadDashboard();
    await refreshCanRageQuit();
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#14395B_0,_#0B1F31_45%,_#081622_100%)] px-4 py-8 text-slate-100 sm:px-8">
      <main className="mx-auto max-w-6xl space-y-6">
        <WalletHeader
          account={account}
          chainId={chainId}
          daoAddress={DAO_CONTRACT_ADDRESS}
          tokenAddress={TOKEN_CONTRACT_ADDRESS}
          isConnecting={isConnecting}
          isMetaMaskInstalled={isMetaMaskInstalled}
          onConnect={connectWallet}
          onDisconnect={disconnectWallet}
          onRefresh={refreshAll}
        />

        <TxStatusBanner error={walletError || daoRead.error} />
        <TxStatusBanner
          error={daoWrite.error}
          statusMessage={daoWrite.statusMessage}
          successMessage={daoWrite.successMessage}
        />
        <TxStatusBanner
          error={rageError}
          statusMessage={rageStatusMessage}
          successMessage={rageSuccessMessage}
        />

        {!hasAddressConfig ? (
          <div className="rounded-2xl border border-amber-300/40 bg-amber-900/40 p-4 text-sm text-amber-100">
            Configure <code>NEXT_PUBLIC_DAO_ADDRESS</code> and{" "}
            <code>NEXT_PUBLIC_TOKEN_ADDRESS</code> in <code>.env.local</code>.
          </div>
        ) : null}

        <StatsGrid
          tokenSymbol={daoRead.tokenSymbol}
          tokenDecimals={daoRead.tokenDecimals}
          tokenBalance={daoRead.tokenBalance}
          userShares={daoRead.userShares}
          totalShares={daoRead.totalShares}
          totalContributed={daoRead.totalContributed}
          reservedFunds={daoRead.reservedFunds}
        />

        <section className="grid gap-6 lg:grid-cols-2">
          <ContributeForm
            tokenSymbol={daoRead.tokenSymbol}
            isSubmitting={isBusy}
            isConnected={isConnected}
            onContribute={daoWrite.contribute}
            onBeforeSubmit={() => {
              daoWrite.clearMessages();
              clearRageMessages();
            }}
          />

          <ProposalForm
            tokenSymbol={daoRead.tokenSymbol}
            isSubmitting={isBusy}
            isConnected={isConnected}
            onCreateProposal={daoWrite.createProposal}
            onBeforeSubmit={() => {
              daoWrite.clearMessages();
              clearRageMessages();
            }}
          />
        </section>

        <RageQuitPanel
          tokenDecimals={daoRead.tokenDecimals}
          tokenSymbol={daoRead.tokenSymbol}
          canRageQuit={canRageQuit}
          isPreviewLoading={isPreviewLoading}
          isSubmitting={isRageSubmitting}
          previewPayout={previewPayout}
          previewAvailableTreasury={previewAvailableTreasury}
          onPreview={preview}
          onRageQuit={submitRageQuit}
          onBeforeAction={() => {
            daoWrite.clearMessages();
            clearRageMessages();
          }}
        />

        <ProposalList
          proposals={daoRead.proposals}
          tokenDecimals={daoRead.tokenDecimals}
          tokenSymbol={daoRead.tokenSymbol}
          currentTimestamp={currentTimestamp}
          isLoading={daoRead.isLoading}
          isConnected={isConnected}
          isSubmitting={isBusy}
          onVote={daoWrite.vote}
          onFinalize={daoWrite.finalize}
          onExecute={daoWrite.execute}
        />
      </main>
    </div>
  );
}
