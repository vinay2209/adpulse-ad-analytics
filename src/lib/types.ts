export type Platform = "google" | "meta" | "tiktok" | "linkedin" | "other";
export type CampaignStatus = "active" | "paused" | "ended";
export type CreativeType = "image" | "video" | "text" | "carousel";
export type LeadStatus = "new" | "qualified" | "converted" | "lost";

export interface Org {
  id: string;
  name: string;
  created_at: string;
}

export interface Profile {
  id: string;
  org_id: string;
  full_name: string | null;
  role: string;
  created_at: string;
}

export interface Campaign {
  id: string;
  org_id: string;
  name: string;
  platform: Platform;
  status: CampaignStatus;
  budget: number | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

export interface Ad {
  id: string;
  org_id: string;
  campaign_id: string;
  name: string;
  creative_type: CreativeType;
  headline: string | null;
  image_url: string | null;
  target_url: string;
  status: CampaignStatus;
  created_at: string;
}

export interface Lead {
  id: string;
  org_id: string;
  ad_id: string;
  campaign_id: string;
  session_id: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  value: number | null;
  status: LeadStatus;
  created_at: string;
}

export interface OverviewStats {
  impressions: number;
  clicks: number;
  leads: number;
  converted_leads: number;
  lead_value: number;
}

export interface DailySeriesPoint {
  day: string;
  impressions: number;
  clicks: number;
  leads: number;
}

export interface CampaignPerformance {
  campaign_id: string;
  name: string;
  platform: Platform;
  status: CampaignStatus;
  impressions: number;
  clicks: number;
  leads: number;
}

export interface AdPerformance {
  ad_id: string;
  name: string;
  creative_type: CreativeType;
  status: CampaignStatus;
  target_url: string;
  impressions: number;
  clicks: number;
  leads: number;
}
