import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const SESSION_COOKIE = "adpulse_sid";

// 1x1 transparent GIF, served after logging an impression event.
// Embed as: <img src="https://<your-domain>/api/pixel/<ad_id>" width="1" height="1" style="display:none" />
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7",
  "base64"
);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ adId: string }> }
) {
  const { adId } = await params;
  const supabase = createAdminClient();

  const { data: ad } = await supabase
    .from("ads")
    .select("id, org_id, campaign_id")
    .eq("id", adId)
    .single();

  if (ad) {
    const sessionId = request.cookies.get(SESSION_COOKIE)?.value || randomUUID();
    await supabase.from("events").insert({
      org_id: ad.org_id,
      ad_id: ad.id,
      campaign_id: ad.campaign_id,
      event_type: "impression",
      session_id: sessionId,
      country: request.headers.get("x-vercel-ip-country") || null,
    });
  }

  return new NextResponse(new Uint8Array(TRANSPARENT_GIF), {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store",
    },
  });
}
