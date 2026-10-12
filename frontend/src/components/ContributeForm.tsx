"use client";

import { FormEvent, useState } from "react";

type ContributeFormProps = {
  tokenSymbol: string;
  isSubmitting: boolean;
  isConnected: boolean;
  onContribute: (amount: string) => Promise<void>;
  onBeforeSubmit?: () => void;
};

export function ContributeForm({
  tokenSymbol,
  isSubmitting,
  isConnected,
  onContribute,
  onBeforeSubmit,
}: ContributeFormProps) {
  const [amount, setAmount] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onBeforeSubmit?.();
    await onContribute(amount);
    setAmount("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-cyan-200/20 bg-slate-900/70 p-6"
    >
      <h2 className="text-xl font-semibold text-cyan-50">Contribute Tokens</h2>
      <p className="mt-1 text-sm text-cyan-100/70">
        1 token = 1 share. One EIP-2612 permit signature authorizes the
        contribution — no separate approve transaction needed.
      </p>
      <input
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        placeholder={`Amount (${tokenSymbol})`}
        className="mt-4 w-full rounded-xl border border-cyan-300/30 bg-slate-950/70 px-3 py-2 outline-none placeholder:text-cyan-200/40 focus:border-cyan-300"
      />
      <button
        type="submit"
        disabled={!isConnected || isSubmitting}
        className="mt-4 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Submitting..." : "Contribute"}
      </button>
    </form>
  );
}
