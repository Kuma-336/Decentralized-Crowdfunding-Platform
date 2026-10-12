"use client";

import { Contract, ContractTransactionResponse, parseUnits } from "ethers";
import { useCallback, useState } from "react";

type RageQuitState = {
  previewPayout: bigint;
  previewAvailableTreasury: bigint;
  canRageQuit: boolean;
  isPreviewLoading: boolean;
  isSubmitting: boolean;
  statusMessage: string;
  successMessage: string;
  error: string;
};

const initialState: RageQuitState = {
  previewPayout: 0n,
  previewAvailableTreasury: 0n,
  canRageQuit: false,
  isPreviewLoading: false,
  isSubmitting: false,
  statusMessage: "",
  successMessage: "",
  error: "",
};

type UseRageQuitArgs = {
  daoRead: Contract | null;
  daoWrite: Contract | null;
  account: string;
  tokenDecimals: number;
  onSuccess?: () => Promise<void> | void;
};

export function useRageQuit({
  daoRead,
  daoWrite,
  account,
  tokenDecimals,
  onSuccess,
}: UseRageQuitArgs) {
  const [state, setState] = useState<RageQuitState>(initialState);

  const clearMessages = useCallback(() => {
    setState((prev) => ({
      ...prev,
      statusMessage: "",
      successMessage: "",
      error: "",
    }));
  }, []);

  const refreshCanRageQuit = useCallback(async () => {
    if (!daoRead || !account) return;
    try {
      const canQuit = (await daoRead.canRageQuit(account)) as boolean;
      setState((prev) => ({ ...prev, canRageQuit: canQuit }));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to read rage quit status";
      setState((prev) => ({ ...prev, error: message }));
    }
  }, [daoRead, account]);

  const preview = useCallback(
    async (sharesToBurnText: string) => {
      if (!daoRead) return;

      let sharesToBurn: bigint;
      try {
        sharesToBurn = parseUnits(sharesToBurnText || "0", tokenDecimals);
      } catch {
        setState((prev) => ({
          ...prev,
          error: "Invalid shares amount.",
        }));
        return;
      }

      if (sharesToBurn <= 0n) {
        setState((prev) => ({
          ...prev,
          previewPayout: 0n,
          previewAvailableTreasury: 0n,
          error: "",
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isPreviewLoading: true,
        error: "",
      }));

      try {
        const result = (await daoRead.previewRageQuit(sharesToBurn)) as [
          bigint,
          bigint
        ];
        setState((prev) => ({
          ...prev,
          previewPayout: result[0],
          previewAvailableTreasury: result[1],
          isPreviewLoading: false,
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to preview rage quit";
        setState((prev) => ({
          ...prev,
          isPreviewLoading: false,
          error: message,
        }));
      }
    },
    [daoRead, tokenDecimals]
  );

  const rageQuit = useCallback(
    async (sharesToBurnText: string) => {
      if (!daoWrite || !account) {
        setState((prev) => ({
          ...prev,
          error: "Connect wallet first.",
        }));
        return;
      }

      let sharesToBurn: bigint;
      try {
        sharesToBurn = parseUnits(sharesToBurnText || "0", tokenDecimals);
      } catch {
        setState((prev) => ({
          ...prev,
          error: "Invalid shares amount.",
        }));
        return;
      }

      if (sharesToBurn <= 0n) {
        setState((prev) => ({
          ...prev,
          error: "Shares to burn must be greater than 0.",
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isSubmitting: true,
        statusMessage: "Submitting rage quit...",
        successMessage: "",
        error: "",
      }));

      try {
        const tx = (await daoWrite.rageQuit(
          sharesToBurn
        )) as ContractTransactionResponse;
        setState((prev) => ({
          ...prev,
          statusMessage: `Pending tx: ${tx.hash}`,
        }));
        await tx.wait();

        setState((prev) => ({
          ...prev,
          isSubmitting: false,
          statusMessage: "",
          successMessage: "Rage quit confirmed.",
          error: "",
        }));

        if (onSuccess) {
          await onSuccess();
        }

        await refreshCanRageQuit();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Rage quit failed";
        setState((prev) => ({
          ...prev,
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: message,
        }));
      }
    },
    [daoWrite, account, tokenDecimals, onSuccess, refreshCanRageQuit]
  );

  return {
    ...state,
    clearMessages,
    refreshCanRageQuit,
    preview,
    rageQuit,
  };
}
