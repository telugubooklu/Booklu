"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/utils/db/client";

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
] as const;

export default function CommunityStatusSelect({
  id,
  currentStatus,
}: {
  id: string;
  currentStatus: string;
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
    const { error: err } = await supabase
      .from("community_profiles")
      .update({ status: next })
      .eq("id", id);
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
    <div className="inline-flex flex-col gap-1">
      <select
        value={value}
        disabled={busy}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
        aria-label="Profile status"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
