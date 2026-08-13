"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getOrgId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id")
    .eq("id", user.id)
    .single();
  if (!profile) throw new Error("No org found");

  return { supabase, orgId: profile.org_id };
}

export async function createCampaign(formData: FormData) {
  const { supabase, orgId } = await getOrgId();

  const { error } = await supabase.from("campaigns").insert({
    org_id: orgId,
    name: String(formData.get("name") || "Untitled campaign"),
    platform: String(formData.get("platform") || "other"),
    status: "active",
    budget: formData.get("budget") ? Number(formData.get("budget")) : null,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/campaigns");
}

export async function updateCampaignStatus(campaignId: string, status: string) {
  const { supabase } = await getOrgId();
  const { error } = await supabase
    .from("campaigns")
    .update({ status })
    .eq("id", campaignId);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/campaigns");
  revalidatePath(`/dashboard/campaigns/${campaignId}`);
}

export async function createAd(campaignId: string, formData: FormData) {
  const { supabase, orgId } = await getOrgId();

  const { error } = await supabase.from("ads").insert({
    org_id: orgId,
    campaign_id: campaignId,
    name: String(formData.get("name") || "Untitled ad"),
    creative_type: String(formData.get("creative_type") || "image"),
    headline: String(formData.get("headline") || "") || null,
    target_url: String(formData.get("target_url") || ""),
    status: "active",
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/campaigns/${campaignId}`);
}

export async function createCampaignAction(formData: FormData) {
  await createCampaign(formData);
  redirect("/dashboard/campaigns");
}
