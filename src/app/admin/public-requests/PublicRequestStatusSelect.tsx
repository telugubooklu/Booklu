"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/db/client";

const STATUS_OPTIONS = ["new", "in_progress", "resolved"] as const;

export default function PublicRequestStatusSelect({
  table,
  id,
  currentStatus,
}: {
  table: "request_change_tickets" | "book_issue_reports";
  id: string;
  currentStatus: string;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus || "new");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = async (next: string) => {
    setStatus(next);
    setBusy(true);
    setError(null);

    const { error: updateError } = await supabase.from(table).update({ status: next }).eq("id", id);
    setBusy(false);

    if (updateError) {
      setError(updateError.message);
      setStatus(currentStatus || "new");
      return;
    }

    router.refresh();
  };

  return (
    <div className="flex flex-col gap-1">
      <select
        value={status}
        onChange={(e) => handleChange(e.target.value)}
        disabled={busy}
        className="min-h-[36px] rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
      >
        {STATUS_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s === "new" ? "New" : s === "in_progress" ? "In Progress" : "Resolved"}
          </option>
        ))}
      </select>
      {error ? <span className="text-[10px] text-red-600">{error}</span> : null}
    </div>
  );
}
