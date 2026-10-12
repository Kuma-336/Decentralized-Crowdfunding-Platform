"use client";

import { FormEvent, useEffect, useState } from "react";
import { formatTokenAmount } from "@/lib/format";

type RageQuitPanelProps = {
  tokenDecimals: number;
  tokenSymbol: string;
  canRageQuit: boolean;
  isPreviewLoading: boolean;
  isSubmitting: boolean;
  previewPayout: bigint;
  previewAvailableTreasury: bigint;
  onPreview: (sharesText: string) => Promise<void>;
  onRageQuit: (sharesText: string) => Promise<void>;
  onBeforeAction?: () => void;
};

export function RageQuitPanel({
  tokenDecimals,
  tokenSymbol,
  canRageQuit,
  isPreviewLoading,
  isSubmitting,
  previewPayout,
  previewAvailableTreasury,
  onPreview,
  onRageQuit,
  onBeforeAction,
}: RageQuitPanelProps) {
  const [sharesText, setSharesText] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      void onPreview(sharesText);
    }, 250);
    return () => clearTimeout(timer);
  }, [sharesText, onPreview]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onBeforeAction?.();
    await onRageQuit(sharesText);
    setSharesText("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-red-300/30 bg-red-950/20 p-6"
    >
      <h2 className="text-xl font-semibold text-red-100">Rage Quit</h2>
      <p className="mt-1 text-sm text-red-100/80">
        Burn shares and exit with proportional treasury that is not reserved.
      </p>
      <p className="mt-1 text-xs text-red-200/80">
        Eligibility: {canRageQuit ? "Ready to rage quit" : "Finalize your highest YES proposal first"}
      </p>
      <input
        value={sharesText}
        onChange={(event) => setSharesText(event.target.value)}
        placeholder={`Shares to burn (${tokenSymbol})`}
        className="mt-4 w-full rounded-xl border border-red-300/30 bg-slate-950/70 px-3 py-2 outline-none placeholder:text-red-200/40 focus:border-red-300"
      />
      <div className="mt-3 rounded-xl border border-red-300/20 bg-red-950/20 p-3 text-xs text-red-100">
        <p>
          Available Treasury:{" "}
          {formatTokenAmount(previewAvailableTreasury, tokenDecimals)} {tokenSymbol}
        </p>
        <p className="mt-1">
          Estimated Payout: {formatTokenAmount(previewPayout, tokenDecimals)} {tokenSymbol}
        </p>
        {isPreviewLoading ? <p className="mt-1 text-red-200/80">Updating preview...</p> : null}
      </div>
      <button
        type="submit"
        disabled={!canRageQuit || isSubmitting}
        className="mt-4 rounded-xl bg-red-400 px-4 py-2 text-sm font-semibold text-red-950 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Submitting..." : "Rage Quit"}
      </button>
    </form>
  );
}
