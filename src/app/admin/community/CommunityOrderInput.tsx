"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/db/client";

export default function CommunityOrderInput({
  id,
  currentOrder,
}: {
  id: string;
  currentOrder: number | null;
}) {
  const router = useRouter();
  const supabase = createClient();
  const initial =
    currentOrder !== null && currentOrder !== undefined ? String(currentOrder) : "";
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveOrder = async (raw: string) => {
    const trimmed = raw.trim();
    const parsed = trimmed === "" ? null : Number.parseInt(trimmed, 10);
    if (trimmed !== "" && (Number.isNaN(parsed) || (parsed as number) < 0)) {
      setError("Enter a non-negative number");
      return;
    }
    if (parsed === currentOrder) return;

    setBusy(true);
    setError(null);
    const { error: err } = await supabase
      .from("community_profiles")
      .update({ display_order: parsed })
      .eq("id", id);
    setBusy(false);

    if (err) {
      setError(err.message);
      return;
    }
    router.refresh();
  };

  return (
    <div className="inline-flex flex-col gap-1">
      <input
        key={initial}
        type="number"
        min={0}
        value={value}
        disabled={busy}
        placeholder="Random"
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => saveOrder(value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            saveOrder(value);
          }
        }}
        className="w-20 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
        title="Set display order (1, 2, 3...) or leave empty for random"
      />
      {error && <p className="text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
