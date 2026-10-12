"use client";

import { FormEvent, useState } from "react";

type ProposalFormProps = {
  tokenSymbol: string;
  isSubmitting: boolean;
  isConnected: boolean;
  onCreateProposal: (
    recipient: string,
    amount: string,
    description: string
  ) => Promise<void>;
  onBeforeSubmit?: () => void;
};

export function ProposalForm({
  tokenSymbol,
  isSubmitting,
  isConnected,
  onCreateProposal,
  onBeforeSubmit,
}: ProposalFormProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onBeforeSubmit?.();
    await onCreateProposal(recipient, amount, description);
    setRecipient("");
    setAmount("");
    setDescription("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-cyan-200/20 bg-slate-900/70 p-6"
    >
      <h2 className="text-xl font-semibold text-cyan-50">Create Proposal</h2>
      <p className="mt-1 text-sm text-cyan-100/70">
        Create a payout proposal for DAO governance.
      </p>
      <input
        value={recipient}
        onChange={(event) => setRecipient(event.target.value)}
        placeholder="Recipient address"
        className="mt-4 w-full rounded-xl border border-cyan-300/30 bg-slate-950/70 px-3 py-2 outline-none placeholder:text-cyan-200/40 focus:border-cyan-300"
      />
      <input
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        placeholder={`Amount (${tokenSymbol})`}
        className="mt-3 w-full rounded-xl border border-cyan-300/30 bg-slate-950/70 px-3 py-2 outline-none placeholder:text-cyan-200/40 focus:border-cyan-300"
      />
      <textarea
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Proposal description"
        className="mt-3 min-h-24 w-full rounded-xl border border-cyan-300/30 bg-slate-950/70 px-3 py-2 outline-none placeholder:text-cyan-200/40 focus:border-cyan-300"
      />
      <button
        type="submit"
        disabled={!isConnected || isSubmitting}
        className="mt-4 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Submitting..." : "Create Proposal"}
      </button>
    </form>
  );
}
