"use client";

import { formatTimestamp, formatTokenAmount, shortenAddress } from "@/lib/format";
import { ProposalView } from "@/types/dao";

type ProposalListProps = {
  proposals: ProposalView[];
  tokenDecimals: number;
  tokenSymbol: string;
  currentTimestamp: number;
  isLoading: boolean;
  isConnected: boolean;
  isSubmitting: boolean;
  onVote: (proposalId: number, support: boolean) => Promise<void>;
  onFinalize: (proposalId: number) => Promise<void>;
  onExecute: (proposalId: number) => Promise<void>;
};

export function ProposalList({
  proposals,
  tokenDecimals,
  tokenSymbol,
  currentTimestamp,
  isLoading,
  isConnected,
  isSubmitting,
  onVote,
  onFinalize,
  onExecute,
}: ProposalListProps) {
  return (
    <section className="rounded-3xl border border-cyan-200/20 bg-slate-900/70 p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-cyan-50">Proposals</h2>
        <p className="text-sm text-cyan-100/70">Total: {proposals.length}</p>
      </div>

      {isLoading ? (
        <p className="text-sm text-cyan-100/80">Loading proposals...</p>
      ) : proposals.length === 0 ? (
        <p className="text-sm text-cyan-100/80">No proposals yet.</p>
      ) : (
        <div className="space-y-4">
          {proposals.map((proposal) => {
            const votingEnded = currentTimestamp >= proposal.endTime;
            const canFinalize = !proposal.finalized && votingEnded;
            const canVote =
              isConnected &&
              !proposal.finalized &&
              !proposal.executed &&
              !proposal.hasVoted &&
              !votingEnded;
            const canExecute =
              isConnected &&
              proposal.finalized &&
              proposal.passed &&
              !proposal.executed;

            return (
              <article
                key={proposal.id}
                className="rounded-2xl border border-cyan-300/20 bg-slate-950/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-cyan-50">
                    Proposal #{proposal.id}
                  </h3>
                  <span className="rounded-full border border-cyan-300/30 px-2 py-0.5 text-xs text-cyan-100">
                    {proposal.executed
                      ? "Executed"
                      : proposal.finalized
                      ? proposal.passed
                        ? "Finalized / Passed"
                        : "Finalized / Rejected"
                      : votingEnded
                      ? "Voting Ended"
                      : "Voting Open"}
                  </span>
                </div>

                <p className="mt-2 text-sm text-cyan-100/90">{proposal.description}</p>
                <div className="mt-3 grid gap-2 text-xs text-cyan-100/80 md:grid-cols-2">
                  <p>Proposer: {shortenAddress(proposal.proposer)}</p>
                  <p>Recipient: {shortenAddress(proposal.recipient)}</p>
                  <p>
                    Amount: {formatTokenAmount(proposal.amount, tokenDecimals)}{" "}
                    {tokenSymbol}
                  </p>
                  <p>Deadline: {formatTimestamp(proposal.endTime)}</p>
                  <p>
                    Yes Votes: {formatTokenAmount(proposal.yesVotes, tokenDecimals)}
                  </p>
                  <p>
                    No Votes: {formatTokenAmount(proposal.noVotes, tokenDecimals)}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void onVote(proposal.id, true)}
                    disabled={!canVote || isSubmitting}
                    className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-semibold text-emerald-950 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Vote Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => void onVote(proposal.id, false)}
                    disabled={!canVote || isSubmitting}
                    className="rounded-lg bg-rose-400 px-3 py-1.5 text-xs font-semibold text-rose-950 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Vote No
                  </button>
                  <button
                    type="button"
                    onClick={() => void onFinalize(proposal.id)}
                    disabled={!canFinalize || isSubmitting}
                    className="rounded-lg border border-cyan-300/40 px-3 py-1.5 text-xs font-semibold text-cyan-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Finalize
                  </button>
                  <button
                    type="button"
                    onClick={() => void onExecute(proposal.id)}
                    disabled={!canExecute || isSubmitting}
                    className="rounded-lg border border-amber-300/40 px-3 py-1.5 text-xs font-semibold text-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Execute
                  </button>
                </div>
                {proposal.hasVoted ? (
                  <p className="mt-2 text-xs text-amber-200">
                    You already voted on this proposal.
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
