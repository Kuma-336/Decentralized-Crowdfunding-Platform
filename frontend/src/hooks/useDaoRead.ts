"use client";

import { Contract } from "ethers";
import { useCallback, useEffect, useState } from "react";
import { ProposalView } from "@/types/dao";

type DaoReadState = {
  proposals: ProposalView[];
  userShares: bigint;
  tokenBalance: bigint;
  totalShares: bigint;
  totalContributed: bigint;
  reservedFunds: bigint;
  proposalCount: number;
  tokenDecimals: number;
  tokenSymbol: string;
  isLoading: boolean;
  error: string;
};

const initialState: DaoReadState = {
  proposals: [],
  userShares: 0n,
  tokenBalance: 0n,
  totalShares: 0n,
  totalContributed: 0n,
  reservedFunds: 0n,
  proposalCount: 0,
  tokenDecimals: 18,
  tokenSymbol: "TOKEN",
  isLoading: false,
  error: "",
};

type ProposalTuple = {
  proposer: string;
  recipient: string;
  amount: bigint;
  description: string;
  yesVotes: bigint;
  noVotes: bigint;
  endTime: bigint;
  finalized: boolean;
  passed: boolean;
  executed: boolean;
};

type ProposalStatusTuple = {
  passed: boolean;
  executable: boolean;
  finalized: boolean;
  executed: boolean;
};

type UseDaoReadArgs = {
  daoRead: Contract | null;
  tokenRead: Contract | null;
  account: string;
  enabled: boolean;
};

export function useDaoRead({ daoRead, tokenRead, account, enabled }: UseDaoReadArgs) {
  const [state, setState] = useState<DaoReadState>(initialState);

  const loadDashboard = useCallback(async () => {
    if (!daoRead || !tokenRead || !enabled) return;

    setState((prev) => ({ ...prev, isLoading: true, error: "" }));
    try {
      let tokenDecimals = 18;
      let tokenSymbol = "TOKEN";

      try {
        tokenDecimals = Number(await tokenRead.decimals());
      } catch {
        tokenDecimals = 18;
      }

      try {
        tokenSymbol = (await tokenRead.symbol()) as string;
      } catch {
        tokenSymbol = "TOKEN";
      }

      const [totalShares, totalContributed, proposalCountRaw, reservedFunds] =
        await Promise.all([
          daoRead.totalShares(),
          daoRead.totalContributed(),
          daoRead.proposalCount(),
          daoRead.reservedFunds(),
        ]);

      const count = Number(proposalCountRaw);
      const proposalIds = Array.from({ length: count }, (_, index) => index);

      const proposalRows = await Promise.all(
        proposalIds.map((id) => daoRead.proposals(id) as Promise<ProposalTuple>)
      );
      const statusRows = await Promise.all(
        proposalIds.map(
          (id) => daoRead.proposalStatus(id) as Promise<ProposalStatusTuple>
        )
      );
      const voteRows =
        account && count > 0
          ? await Promise.all(
              proposalIds.map((id) =>
                daoRead.hasVoted(id, account) as Promise<boolean>
              )
            )
          : Array.from({ length: count }, () => false);

      const proposals: ProposalView[] = proposalRows.map((row, index) => ({
        id: index,
        proposer: row.proposer,
        recipient: row.recipient,
        amount: row.amount,
        description: row.description,
        yesVotes: row.yesVotes,
        noVotes: row.noVotes,
        endTime: Number(row.endTime),
        finalized: row.finalized || statusRows[index]?.finalized || false,
        passed: row.passed || statusRows[index]?.passed || false,
        executed: row.executed || statusRows[index]?.executed || false,
        executable: statusRows[index]?.executable || false,
        hasVoted: voteRows[index] ?? false,
      }));

      let userShares = 0n;
      let tokenBalance = 0n;
      if (account) {
        [userShares, tokenBalance] = await Promise.all([
          daoRead.shares(account) as Promise<bigint>,
          tokenRead.balanceOf(account) as Promise<bigint>,
        ]);
      }

      setState((prev) => ({
        ...prev,
        proposals,
        userShares,
        tokenBalance,
        totalShares: totalShares as bigint,
        totalContributed: totalContributed as bigint,
        reservedFunds: reservedFunds as bigint,
        proposalCount: count,
        tokenDecimals,
        tokenSymbol,
        isLoading: false,
        error: "",
      }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load contract data";
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: message,
      }));
    }
  }, [daoRead, tokenRead, account, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      void loadDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [enabled, loadDashboard]);

  return {
    ...state,
    loadDashboard,
  };
}
