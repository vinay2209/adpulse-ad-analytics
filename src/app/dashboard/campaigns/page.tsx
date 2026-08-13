import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import type { CampaignPerformance } from "@/lib/types";
import { createCampaignAction } from "./actions";

function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default async function CampaignsPage() {
  const supabase = await createClient();

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 20);

  const { data: campaigns } = await supabase.rpc("get_campaign_performance", {
    p_start: fmtDate(start),
    p_end: fmtDate(end),
  });

  const rows = (campaigns as CampaignPerformance[]) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Campaigns</h1>
          <p className="text-sm text-neutral-500">
            {rows.length} campaign{rows.length === 1 ? "" : "s"} · last 21 days
          </p>
        </div>
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200">
            New campaign
          </summary>
          <form
            action={createCampaignAction}
            className="absolute right-0 z-10 mt-2 w-72 space-y-3 rounded-lg border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-800 dark:bg-neutral-950"
          >
            <div>
              <label className="mb-1 block text-xs font-medium">Name</label>
              <input
                name="name"
                required
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
                placeholder="Summer Sale — Search"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Platform</label>
              <select
                name="platform"
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
              >
                <option value="google">Google</option>
                <option value="meta">Meta</option>
                <option value="tiktok">TikTok</option>
                <option value="linkedin">LinkedIn</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Budget (optional)</label>
              <input
                name="budget"
                type="number"
                min="0"
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
                placeholder="1000"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Create
            </button>
          </form>
        </details>
      </div>

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
              <th className="px-4 py-2 font-medium">Campaign</th>
              <th className="px-4 py-2 font-medium">Platform</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Impressions</th>
              <th className="px-4 py-2 text-right font-medium">Clicks</th>
              <th className="px-4 py-2 text-right font-medium">CTR</th>
              <th className="px-4 py-2 text-right font-medium">Leads</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr
                key={c.campaign_id}
                className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50 dark:border-neutral-900 dark:hover:bg-neutral-900"
              >
                <td className="px-4 py-2">
                  <Link
                    href={`/dashboard/campaigns/${c.campaign_id}`}
                    className="font-medium hover:underline"
                  >
                    {c.name}
                  </Link>
                </td>
                <td className="px-4 py-2 capitalize text-neutral-500">{c.platform}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-2 text-right">{c.impressions.toLocaleString()}</td>
                <td className="px-4 py-2 text-right">{c.clicks.toLocaleString()}</td>
                <td className="px-4 py-2 text-right text-neutral-500">
                  {c.impressions ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0.0"}%
                </td>
                <td className="px-4 py-2 text-right">{c.leads.toLocaleString()}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                  No campaigns yet. Create one to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
