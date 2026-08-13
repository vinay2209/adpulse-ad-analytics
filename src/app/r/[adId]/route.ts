import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const SESSION_COOKIE = "adpulse_sid";

function detectDevice(userAgent: string | null): string {
  const ua = (userAgent || "").toLowerCase();
  if (/mobile|android|iphone/.test(ua)) return "mobile";
  if (/ipad|tablet/.test(ua)) return "tablet";
  return "desktop";
}

// Point your ad's final/destination URL at:
//   https://<your-domain>/r/<ad_id>
// Every click is logged, then the visitor is redirected to the ad's real
// target URL. A first-party session cookie is set so a lead submitted later
// on the landing page can be attributed back to this ad/campaign.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ adId: string }> }
) {
  const { adId } = await params;
  const supabase = createAdminClient();

  const { data: ad, error } = await supabase
    .from("ads")
    .select("id, org_id, campaign_id, target_url")
    .eq("id", adId)
    .single();

  if (error || !ad) {
    return NextResponse.redirect(new URL("/", request.url), { status: 302 });
  }

  const existingSession = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionId = existingSession || randomUUID();

  await supabase.from("events").insert({
    org_id: ad.org_id,
    ad_id: ad.id,
    campaign_id: ad.campaign_id,
    event_type: "click",
    session_id: sessionId,
    device: detectDevice(request.headers.get("user-agent")),
    country: request.headers.get("x-vercel-ip-country") || null,
  });

  // Append a click id to the destination URL (like gclid/fbclid) so the
  // landing page can capture it and send it back with a lead — this is what
  // makes attribution work even when the landing page lives on another domain.
  const destination = new URL(ad.target_url);
  destination.searchParams.set("adpulse_sid", sessionId);
  destination.searchParams.set("adpulse_ad", ad.id);

  const response = NextResponse.redirect(destination.toString(), { status: 302 });
  response.cookies.set(SESSION_COOKIE, sessionId, {
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
    sameSite: "lax",
  });
  return response;
}
