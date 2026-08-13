import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/KpiCard";
import { DailySeriesChart } from "@/components/DailySeriesChart";
import { StatusBadge } from "@/components/StatusBadge";
import { SeedButton } from "@/components/SeedButton";
import type {
  OverviewStats,
  DailySeriesPoint,
  CampaignPerformance,
} from "@/lib/types";

function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function pct(numerator: number, denominator: number) {
  if (!denominator) return "0%";
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

export default async function OverviewPage() {
  const supabase = await createClient();

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 20);

  const { count: campaignCount } = await supabase
    .from("campaigns")
    .select("id", { count: "exact", head: true });

  if (!campaignCount) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 p-12 text-center dark:border-neutral-800">
        <h2 className="text-lg font-semibold">No data yet</h2>
        <p className="mt-1 max-w-sm text-sm text-neutral-500">
          Generate sample campaigns, ads, clicks and leads to explore the
          dashboard, or create your first campaign manually.
        </p>
        <div className="mt-6 flex gap-3">
          <SeedButton />
          <Link
            href="/dashboard/campaigns"
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Create campaign
          </Link>
        </div>
      </div>
    );
  }

  const [{ data: statsRows }, { data: series }, { data: campaigns }] = await Promise.all([
    supabase.rpc("get_overview_stats", {
      p_start: fmtDate(start),
      p_end: fmtDate(end),
    }),
    supabase.rpc("get_daily_series", {
      p_start: fmtDate(start),
      p_end: fmtDate(end),
    }),
    supabase.rpc("get_campaign_performance", {
      p_start: fmtDate(start),
      p_end: fmtDate(end),
    }),
  ]);

  const stats: OverviewStats = (statsRows?.[0] as OverviewStats) || {
    impressions: 0,
    clicks: 0,
    leads: 0,
    converted_leads: 0,
    lead_value: 0,
  };
  const dailySeries = (series as DailySeriesPoint[]) || [];
  const campaignPerf = ((campaigns as CampaignPerformance[]) || []).slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Overview</h1>
        <p className="text-sm text-neutral-500">Last 21 days across all campaigns</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard label="Impressions" value={stats.impressions.toLocaleString()} />
        <KpiCard
          label="Clicks"
          value={stats.clicks.toLocaleString()}
          sub={`CTR ${pct(stats.clicks, stats.impressions)}`}
        />
        <KpiCard
          label="Leads"
          value={stats.leads.toLocaleString()}
          sub={`${pct(stats.leads, stats.clicks)} of clicks`}
        />
        <KpiCard
          label="Converted"
          value={stats.converted_leads.toLocaleString()}
          sub={`${pct(stats.converted_leads, stats.leads)} of leads`}
        />
        <KpiCard
          label="Revenue"
          value={`$${Number(stats.lead_value || 0).toLocaleString()}`}
        />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="mb-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Impressions, clicks &amp; leads over time
        </h2>
        <DailySeriesChart data={dailySeries} />
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
          <h2 className="text-sm font-medium">Top campaigns</h2>
          <Link href="/dashboard/campaigns" className="text-xs font-medium text-neutral-500 hover:underline">
            View all
          </Link>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-left text-xs uppercase text-neutral-500 dark:border-neutral-900">
              <th className="px-4 py-2 font-medium">Campaign</th>
              <th className="px-4 py-2 font-medium">Platform</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 text-right font-medium">Clicks</th>
              <th className="px-4 py-2 text-right font-medium">CTR</th>
              <th className="px-4 py-2 text-right font-medium">Leads</th>
            </tr>
          </thead>
          <tbody>
            {campaignPerf.map((c) => (
              <tr
                key={c.campaign_id}
                className="border-b border-neutral-50 last:border-0 dark:border-neutral-900"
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
                <td className="px-4 py-2 text-right">{c.clicks.toLocaleString()}</td>
                <td className="px-4 py-2 text-right text-neutral-500">
                  {pct(c.clicks, c.impressions)}
                </td>
                <td className="px-4 py-2 text-right">{c.leads.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
