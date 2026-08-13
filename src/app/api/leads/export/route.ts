import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data } = await supabase
    .from("leads")
    .select("created_at, name, email, phone, value, status, ads(name), campaigns(name)")
    .order("created_at", { ascending: false });

  const rows = (data as unknown as Array<{
    created_at: string;
    name: string | null;
    email: string | null;
    phone: string | null;
    value: number | null;
    status: string;
    ads: { name: string } | null;
    campaigns: { name: string } | null;
  }>) || [];

  const header = ["Date", "Name", "Email", "Phone", "Value", "Status", "Campaign", "Ad"];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.created_at,
        r.name,
        r.email,
        r.phone,
        r.value,
        r.status,
        r.campaigns?.name,
        r.ads?.name,
      ]
        .map(csvEscape)
        .join(",")
    );
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
