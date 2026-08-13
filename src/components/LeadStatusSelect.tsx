"use client";

import { useTransition } from "react";
import { updateLeadStatus } from "@/app/dashboard/leads/actions";
import type { LeadStatus } from "@/lib/types";

const OPTIONS: LeadStatus[] = ["new", "qualified", "converted", "lost"];

export function LeadStatusSelect({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const [isPending, startTransition] = useTransition();

  return (
    <select
      defaultValue={status}
      disabled={isPending}
      onChange={(e) => startTransition(() => updateLeadStatus(leadId, e.target.value))}
      className="rounded-md border border-neutral-300 bg-transparent px-2 py-1 text-xs capitalize outline-none disabled:opacity-50 dark:border-neutral-700"
    >
      {OPTIONS.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
