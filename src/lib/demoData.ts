import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

const DEMO_CAMPAIGNS: Array<{
  name: string;
  platform: "google" | "meta" | "tiktok" | "linkedin";
  ads: Array<{ name: string; creative_type: "image" | "video" | "text"; headline: string }>;
}> = [
  {
    name: "Search — Brand Terms",
    platform: "google",
    ads: [
      { name: "Brand Search — Ad A", creative_type: "text", headline: "Get Started Free Today" },
      { name: "Brand Search — Ad B", creative_type: "text", headline: "#1 Rated Solution" },
    ],
  },
  {
    name: "Retargeting — Warm Audience",
    platform: "meta",
    ads: [
      { name: "Carousel — Product Showcase", creative_type: "image", headline: "See What's New" },
      { name: "Video — Customer Story", creative_type: "video", headline: "Hear From Our Customers" },
    ],
  },
  {
    name: "Prospecting — Lookalike",
    platform: "tiktok",
    ads: [
      { name: "Short-form — Demo Clip", creative_type: "video", headline: "Watch It In Action" },
    ],
  },
  {
    name: "B2B — Decision Makers",
    platform: "linkedin",
    ads: [
      { name: "Sponsored — Case Study", creative_type: "image", headline: "How We Cut Costs 40%" },
    ],
  },
];

const DEVICES = ["desktop", "mobile", "mobile", "tablet"];
const COUNTRIES = ["US", "US", "GB", "IN", "CA", "DE"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function insertInBatches(
  supabase: SupabaseClient,
  table: string,
  rows: Record<string, unknown>[],
  batchSize = 1000,
  concurrency = 4
) {
  const batches: Record<string, unknown>[][] = [];
  for (let i = 0; i < rows.length; i += batchSize) {
    batches.push(rows.slice(i, i + batchSize));
  }

  for (let i = 0; i < batches.length; i += concurrency) {
    const group = batches.slice(i, i + concurrency);
    const results = await Promise.all(
      group.map((batch) => supabase.from(table).insert(batch))
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  }
}

// Generates realistic-looking campaigns/ads (if the org has none yet) and a
// trailing window of impression/click events plus leads, batch-inserted the
// same way a real ingestion pipeline would flush buffered events.
export async function seedDemoData(
  supabase: SupabaseClient,
  orgId: string,
  days = 21,
  baseUrl = "https://example.com"
) {
  const { data: existingCampaigns } = await supabase
    .from("campaigns")
    .select("id")
    .eq("org_id", orgId)
    .limit(1);

  let campaignIds: { id: string; platform: string }[] = [];
  let adRows: { id: string; campaign_id: string }[] = [];

  if (!existingCampaigns || existingCampaigns.length === 0) {
    const campaignsToInsert = DEMO_CAMPAIGNS.map((c) => ({
      org_id: orgId,
      name: c.name,
      platform: c.platform,
      status: "active",
      budget: randInt(500, 5000),
    }));
    const { data: insertedCampaigns, error: campaignError } = await supabase
      .from("campaigns")
      .insert(campaignsToInsert)
      .select("id, name, platform");
    if (campaignError) throw campaignError;

    const adsToInsert: Record<string, unknown>[] = [];
    for (const campaign of insertedCampaigns!) {
      const source = DEMO_CAMPAIGNS.find((c) => c.name === campaign.name)!;
      for (const ad of source.ads) {
        adsToInsert.push({
          org_id: orgId,
          campaign_id: campaign.id,
          name: ad.name,
          creative_type: ad.creative_type,
          headline: ad.headline,
          target_url: `${baseUrl}/?utm_source=${campaign.platform}`,
          status: "active",
        });
      }
    }
    const { data: insertedAds, error: adError } = await supabase
      .from("ads")
      .insert(adsToInsert)
      .select("id, campaign_id");
    if (adError) throw adError;

    campaignIds = insertedCampaigns!.map((c) => ({ id: c.id, platform: c.platform }));
    adRows = insertedAds!;
  } else {
    const { data: campaigns } = await supabase
      .from("campaigns")
      .select("id, platform")
      .eq("org_id", orgId);
    const { data: ads } = await supabase
      .from("ads")
      .select("id, campaign_id")
      .eq("org_id", orgId);
    campaignIds = campaigns || [];
    adRows = ads || [];
  }

  const events: Record<string, unknown>[] = [];
  const leads: Record<string, unknown>[] = [];
  const campaignByAd = new Map(adRows.map((a) => [a.id, a.campaign_id]));

  const now = new Date();
  for (let dayOffset = days - 1; dayOffset >= 0; dayOffset--) {
    const day = new Date(now);
    day.setDate(day.getDate() - dayOffset);

    for (const ad of adRows) {
      const campaignId = campaignByAd.get(ad.id)!;
      const impressions = randInt(15, 120);
      const ctr = Math.random() * 0.06 + 0.01; // 1% - 7%
      const clicks = Math.max(0, Math.round(impressions * ctr));
      const leadRate = Math.random() * 0.15 + 0.03; // 3% - 18%
      const leadCount = Math.max(0, Math.round(clicks * leadRate));

      for (let i = 0; i < impressions; i++) {
        events.push({
          org_id: orgId,
          ad_id: ad.id,
          campaign_id: campaignId,
          event_type: "impression",
          session_id: randomUUID(),
          device: pick(DEVICES),
          country: pick(COUNTRIES),
          occurred_at: randomTimeOnDay(day),
        });
      }

      const clickSessions: string[] = [];
      for (let i = 0; i < clicks; i++) {
        const sessionId = randomUUID();
        clickSessions.push(sessionId);
        events.push({
          org_id: orgId,
          ad_id: ad.id,
          campaign_id: campaignId,
          event_type: "click",
          session_id: sessionId,
          device: pick(DEVICES),
          country: pick(COUNTRIES),
          occurred_at: randomTimeOnDay(day),
        });
      }

      for (let i = 0; i < Math.min(leadCount, clickSessions.length); i++) {
        const statusRoll = Math.random();
        const status =
          statusRoll < 0.4 ? "converted" : statusRoll < 0.7 ? "qualified" : statusRoll < 0.9 ? "new" : "lost";
        leads.push({
          org_id: orgId,
          ad_id: ad.id,
          campaign_id: campaignId,
          session_id: clickSessions[i],
          name: `Lead ${randomUUID().slice(0, 6)}`,
          email: `lead${randomUUID().slice(0, 6)}@example.com`,
          phone: null,
          value: status === "converted" ? randInt(50, 900) : null,
          status,
          created_at: randomTimeOnDay(day),
        });
      }
    }
  }

  await insertInBatches(supabase, "events", events);
  await insertInBatches(supabase, "leads", leads);

  return {
    campaigns: campaignIds.length,
    ads: adRows.length,
    events: events.length,
    leads: leads.length,
  };
}

function randomTimeOnDay(day: Date): string {
  const d = new Date(day);
  d.setHours(randInt(0, 23), randInt(0, 59), randInt(0, 59), 0);
  return d.toISOString();
}
