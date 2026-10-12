export type ProposalView = {
  id: number;
  proposer: string;
  recipient: string;
  amount: bigint;
  description: string;
  yesVotes: bigint;
  noVotes: bigint;
  endTime: number;
  finalized: boolean;
  passed: boolean;
  executed: boolean;
  executable: boolean;
  hasVoted: boolean;
};
