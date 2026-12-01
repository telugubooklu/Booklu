"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/utils/db/client";

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "reviewed", label: "Reviewed" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
] as const;

export default function SubmissionStatusSelect({
  id,
  currentStatus,
  compact,
}: {
  id: string;
  currentStatus: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [value, setValue] = useState(currentStatus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValue(currentStatus);
  }, [currentStatus]);

  const onChange = async (next: string) => {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from("book_submissions").update({ status: next }).eq("id", id);
    setBusy(false);
    if (err) {
      setError(err.message);
      setValue(currentStatus);
      return;
    }
    setValue(next);
    router.refresh();
  };

  return (
    <div className={compact ? "inline-flex flex-col items-end gap-1" : "space-y-1"}>
      <select
        value={value}
        disabled={busy}
        onChange={(e) => onChange(e.target.value)}
        className={`min-h-[44px] rounded-lg border border-gray-300 bg-white px-2 py-2 text-base font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50 sm:min-h-0 sm:py-1.5 sm:text-sm ${compact ? "min-w-[130px]" : "max-w-xs"}`}
        aria-label="Submission status"
      >
        {!STATUSES.some((s) => s.value === currentStatus) && (
          <option value={currentStatus}>{currentStatus}</option>
        )}
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
