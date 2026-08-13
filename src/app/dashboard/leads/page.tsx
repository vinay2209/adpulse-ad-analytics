import Link from "next/link";
import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LeadStatusSelect } from "@/components/LeadStatusSelect";
import type { LeadStatus } from "@/lib/types";

interface LeadRow {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  value: number | null;
  status: LeadStatus;
  created_at: string;
  ads: { name: string } | null;
  campaigns: { name: string } | null;
}

const FILTERS: Array<{ label: string; value: string }> = [
  { label: "All", value: "" },
  { label: "New", value: "new" },
  { label: "Qualified", value: "qualified" },
  { label: "Converted", value: "converted" },
  { label: "Lost", value: "lost" },
];

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("leads")
    .select("id, name, email, phone, value, status, created_at, ads(name), campaigns(name)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (status) query = query.eq("status", status);

  const { data } = await query;
  const leads = (data as unknown as LeadRow[]) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Leads</h1>
          <p className="text-sm text-neutral-500">
            {leads.length} lead{leads.length === 1 ? "" : "s"}
          </p>
        </div>
        <a
          href="/api/leads/export"
          className="flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          <Download size={14} />
          Export CSV
        </a>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/dashboard/leads?status=${f.value}` : "/dashboard/leads"}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              (status || "") === f.value
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "border border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
              <th className="px-4 py-2 font-medium">Lead</th>
              <th className="px-4 py-2 font-medium">Campaign / Ad</th>
              <th className="px-4 py-2 font-medium">Value</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr
                key={lead.id}
                className="border-b border-neutral-50 last:border-0 dark:border-neutral-900"
              >
                <td className="px-4 py-2">
                  <div className="font-medium">{lead.name || "—"}</div>
                  <div className="text-xs text-neutral-500">{lead.email || lead.phone || ""}</div>
                </td>
                <td className="px-4 py-2 text-neutral-500">
                  <div>{lead.campaigns?.name || "—"}</div>
                  <div className="text-xs">{lead.ads?.name}</div>
                </td>
                <td className="px-4 py-2">{lead.value ? `$${lead.value}` : "—"}</td>
                <td className="px-4 py-2">
                  <LeadStatusSelect leadId={lead.id} status={lead.status} />
                </td>
                <td className="px-4 py-2 text-neutral-500">
                  {new Date(lead.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-neutral-500">
                  No leads {status ? `with status "${status}"` : "yet"}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
