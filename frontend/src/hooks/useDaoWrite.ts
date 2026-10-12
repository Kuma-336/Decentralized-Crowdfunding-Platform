"use client";

import {
  Contract,
  ContractTransactionResponse,
  isAddress,
  JsonRpcSigner,
  parseUnits,
  Signature,
} from "ethers";
import { useCallback, useState } from "react";

const PERMIT_TYPES: Record<string, { name: string; type: string }[]> = {
  Permit: [
    { name: "owner", type: "address" },
    { name: "spender", type: "address" },
    { name: "value", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
};

const PERMIT_DEADLINE_SECONDS = 20 * 60; // 签名 20 分钟内有效

type TxState = {
  isSubmitting: boolean;
  statusMessage: string;
  successMessage: string;
  error: string;
};

const initialTxState: TxState = {
  isSubmitting: false,
  statusMessage: "",
  successMessage: "",
  error: "",
};

type UseDaoWriteArgs = {
  daoWrite: Contract | null;
  tokenWrite: Contract | null;
  daoAddress: string;
  account: string;
  signer: JsonRpcSigner | null;
  tokenDecimals: number;
  onSuccess?: () => Promise<void> | void;
};

export function useDaoWrite({
  daoWrite,
  tokenWrite,
  daoAddress,
  account,
  signer,
  tokenDecimals,
  onSuccess,
}: UseDaoWriteArgs) {
  const [tx, setTx] = useState<TxState>(initialTxState);

  const clearMessages = useCallback(() => {
    setTx(initialTxState);
  }, []);

  const runTx = useCallback(
    async (
      actionLabel: string,
      action: () => Promise<ContractTransactionResponse>
    ) => {
      setTx({
        isSubmitting: true,
        statusMessage: actionLabel,
        successMessage: "",
        error: "",
      });

      try {
        const txResponse = await action();
        setTx((prev) => ({
          ...prev,
          statusMessage: `Pending tx: ${txResponse.hash}`,
        }));

        await txResponse.wait();

        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "Transaction confirmed.",
          error: "",
        });

        if (onSuccess) {
          await onSuccess();
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Transaction failed";
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: message,
        });
      }
    },
    [onSuccess]
  );

  const contribute = useCallback(
    async (amount: string) => {
      if (!daoWrite || !tokenWrite || !signer || !account) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Connect wallet first.",
        });
        return;
      }

      let parsed: bigint;
      try {
        parsed = parseUnits(amount || "0", tokenDecimals);
      } catch {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Invalid amount format.",
        });
        return;
      }

      if (parsed <= 0n) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Amount must be greater than 0.",
        });
        return;
      }

      await runTx("Sign permit and contribute...", async () => {
        const [tokenName, nonce, network, tokenAddress] = await Promise.all([
          tokenWrite.name() as Promise<string>,
          tokenWrite.nonces(account) as Promise<bigint>,
          signer.provider.getNetwork(),
          tokenWrite.getAddress(),
        ]);

        const deadline = BigInt(Math.floor(Date.now() / 1000) + PERMIT_DEADLINE_SECONDS);

        // EIP-2612: 签名授权即可完成贡献，无需单独发起 approve 交易
        const signature = await signer.signTypedData(
          {
            name: tokenName,
            version: "1",
            chainId: network.chainId,
            verifyingContract: tokenAddress,
          },
          PERMIT_TYPES,
          {
            owner: account,
            spender: daoAddress,
            value: parsed,
            nonce,
            deadline,
          }
        );
        const { v, r, s } = Signature.from(signature);

        return daoWrite.contributeWithPermit(
          parsed,
          deadline,
          v,
          r,
          s
        ) as Promise<ContractTransactionResponse>;
      });
    },
    [daoWrite, tokenWrite, signer, account, tokenDecimals, runTx, daoAddress]
  );

  const createProposal = useCallback(
    async (recipient: string, amount: string, description: string) => {
      if (!daoWrite) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Connect wallet first.",
        });
        return;
      }

      let parsed: bigint;
      try {
        parsed = parseUnits(amount || "0", tokenDecimals);
      } catch {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Invalid amount format.",
        });
        return;
      }

      if (parsed <= 0n) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Amount must be greater than 0.",
        });
        return;
      }

      if (!description.trim()) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Description cannot be empty.",
        });
        return;
      }

      if (!isAddress(recipient)) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Recipient address is invalid.",
        });
        return;
      }

      await runTx("Creating proposal...", async () => {
        return daoWrite.createProposal(
          recipient,
          parsed,
          description
        ) as Promise<ContractTransactionResponse>;
      });
    },
    [daoWrite, tokenDecimals, runTx]
  );

  const vote = useCallback(
    async (proposalId: number, support: boolean) => {
      if (!daoWrite) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Connect wallet first.",
        });
        return;
      }

      await runTx("Submitting vote...", async () => {
        return daoWrite.vote(
          proposalId,
          support
        ) as Promise<ContractTransactionResponse>;
      });
    },
    [daoWrite, runTx]
  );

  const finalize = useCallback(
    async (proposalId: number) => {
      if (!daoWrite) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Connect wallet first.",
        });
        return;
      }

      await runTx("Finalizing proposal...", async () => {
        return daoWrite.finalizeProposal(
          proposalId
        ) as Promise<ContractTransactionResponse>;
      });
    },
    [daoWrite, runTx]
  );

  const execute = useCallback(
    async (proposalId: number) => {
      if (!daoWrite) {
        setTx({
          isSubmitting: false,
          statusMessage: "",
          successMessage: "",
          error: "Connect wallet first.",
        });
        return;
      }

      await runTx("Executing proposal...", async () => {
        return daoWrite.executeProposal(
          proposalId
        ) as Promise<ContractTransactionResponse>;
      });
    },
    [daoWrite, runTx]
  );

  return {
    ...tx,
    clearMessages,
    contribute,
    createProposal,
    vote,
    finalize,
    execute,
  };
}
