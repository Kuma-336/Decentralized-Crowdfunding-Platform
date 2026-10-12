type TxStatusBannerProps = {
  error?: string;
  statusMessage?: string;
  successMessage?: string;
};

export function TxStatusBanner({
  error,
  statusMessage,
  successMessage,
}: TxStatusBannerProps) {
  return (
    <>
      {error ? (
        <div className="rounded-2xl border border-rose-300/40 bg-rose-900/40 p-4 text-sm text-rose-100">
          {error}
        </div>
      ) : null}
      {statusMessage ? (
        <div className="rounded-2xl border border-amber-300/40 bg-amber-900/40 p-4 text-sm text-amber-100">
          {statusMessage}
        </div>
      ) : null}
      {successMessage ? (
        <div className="rounded-2xl border border-emerald-300/40 bg-emerald-900/40 p-4 text-sm text-emerald-100">
          {successMessage}
        </div>
      ) : null}
    </>
  );
}
