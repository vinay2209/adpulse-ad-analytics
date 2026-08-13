import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { CopyField } from "@/components/CopyField";
import type { AdPerformance, Campaign } from "@/lib/types";
import { createAd } from "../actions";

function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const headerList = await headers();
  const host = headerList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("*")
    .eq("id", id)
    .single<Campaign>();

  if (!campaign) notFound();

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 20);

  const { data: ads } = await supabase.rpc("get_ad_performance", {
    p_campaign_id: id,
    p_start: fmtDate(start),
    p_end: fmtDate(end),
  });

  const adRows = (ads as AdPerformance[]) || [];
  const boundCreateAd = createAd.bind(null, id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">{campaign.name}</h1>
            <StatusBadge status={campaign.status} />
          </div>
          <p className="text-sm capitalize text-neutral-500">
            {campaign.platform} · {adRows.length} ad{adRows.length === 1 ? "" : "s"}
            {campaign.budget ? ` · $${campaign.budget} budget` : ""}
          </p>
        </div>
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200">
            New ad
          </summary>
          <form
            action={boundCreateAd}
            className="absolute right-0 z-10 mt-2 w-80 space-y-3 rounded-lg border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-800 dark:bg-neutral-950"
          >
            <div>
              <label className="mb-1 block text-xs font-medium">Ad name</label>
              <input
                name="name"
                required
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
                placeholder="Homepage Hero — Variant A"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Headline</label>
              <input
                name="headline"
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
                placeholder="Get 20% off today"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Creative type</label>
              <select
                name="creative_type"
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
                <option value="text">Text</option>
                <option value="carousel">Carousel</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Destination URL</label>
              <input
                name="target_url"
                type="url"
                required
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
                placeholder="https://yoursite.com/landing"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              Create ad
            </button>
          </form>
        </details>
      </div>

      <div className="space-y-4">
        {adRows.map((ad) => (
          <div
            key={ad.ad_id}
            className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{ad.name}</h3>
                  <StatusBadge status={ad.status} />
                </div>
                <p className="text-xs capitalize text-neutral-500">{ad.creative_type} creative</p>
              </div>
              <div className="flex gap-6 text-sm">
                <div className="text-right">
                  <div className="text-xs text-neutral-500">Impressions</div>
                  <div className="font-medium">{ad.impressions.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-neutral-500">Clicks</div>
                  <div className="font-medium">{ad.clicks.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-neutral-500">CTR</div>
                  <div className="font-medium">
                    {ad.impressions ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : "0.0"}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-neutral-500">Leads</div>
                  <div className="font-medium">{ad.leads.toLocaleString()}</div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CopyField label="Click-tracking URL (use as your ad's final URL)" value={`${baseUrl}/r/${ad.ad_id}`} />
              <CopyField label="Impression pixel (embed on placements)" value={`${baseUrl}/api/pixel/${ad.ad_id}`} />
            </div>
          </div>
        ))}
        {adRows.length === 0 && (
          <p className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-800">
            No ads yet. Add one to get a trackable link.
          </p>
        )}
      </div>
    </div>
  );
}
