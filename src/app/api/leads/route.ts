import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Public lead-capture endpoint, meant to be called from a buyer's own landing
// page (a different domain than this dashboard), so CORS is wide open here.
// Required body fields: ad_id, adpulse_sid (the click id from the /r redirect).
// Optional: name, email, phone, value.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: corsHeaders }
    );
  }

  const adId = String(body.ad_id || "");
  const sessionId = body.adpulse_sid ? String(body.adpulse_sid) : null;

  if (!adId) {
    return NextResponse.json(
      { error: "ad_id is required" },
      { status: 400, headers: corsHeaders }
    );
  }

  const supabase = createAdminClient();
  const { data: ad, error: adError } = await supabase
    .from("ads")
    .select("id, org_id, campaign_id")
    .eq("id", adId)
    .single();

  if (adError || !ad) {
    return NextResponse.json(
      { error: "Unknown ad_id" },
      { status: 404, headers: corsHeaders }
    );
  }

  const { data: lead, error } = await supabase
    .from("leads")
    .insert({
      org_id: ad.org_id,
      ad_id: ad.id,
      campaign_id: ad.campaign_id,
      session_id: sessionId,
      name: body.name ? String(body.name) : null,
      email: body.email ? String(body.email) : null,
      phone: body.phone ? String(body.phone) : null,
      value: body.value ? Number(body.value) : null,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Could not save lead" },
      { status: 500, headers: corsHeaders }
    );
  }

  return NextResponse.json({ ok: true, lead_id: lead.id }, { headers: corsHeaders });
}
