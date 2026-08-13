import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { SeedButton } from "@/components/SeedButton";
import { updateOrgName } from "./actions";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("org_id, orgs(name)")
    .eq("id", user!.id)
    .single();

  const orgName = (profile?.orgs as unknown as { name: string } | null)?.name || "";
  const headerList = await headers();
  const host = headerList.get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-neutral-500">Workspace, data, and integration options</p>
      </div>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Workspace name</h2>
        <p className="mt-1 text-xs text-neutral-500">Shown in the sidebar and reports.</p>
        <form action={updateOrgName} className="mt-3 flex gap-2">
          <input
            name="name"
            defaultValue={orgName}
            className="flex-1 rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-900 dark:border-neutral-700"
          />
          <button
            type="submit"
            className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Save
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Sample data</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Populate this workspace with demo campaigns, ads, clicks and leads to explore the
          dashboard.
        </p>
        <div className="mt-3">
          <SeedButton />
        </div>
      </section>

      <section className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <h2 className="text-sm font-medium">Integration</h2>
        <p className="mt-1 text-xs text-neutral-500">
          How to wire up real campaigns, once you have ads of your own.
        </p>

        <div className="mt-4 space-y-4 text-sm">
          <div>
            <div className="font-medium">1. Point your ad&apos;s destination URL at AdPulse</div>
            <p className="mt-1 text-neutral-500">
              In each campaign, copy the ad&apos;s click-tracking URL and use it as the
              &quot;Final URL&quot; / destination link in Google Ads, Meta Ads Manager, etc.
              AdPulse logs the click, then redirects the visitor to your real landing page.
            </p>
          </div>

          <div>
            <div className="font-medium">2. Capture leads on your landing page</div>
            <p className="mt-1 text-neutral-500">
              AdPulse appends <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-900">adpulse_sid</code> and{" "}
              <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-900">adpulse_ad</code> query
              params to the redirect. Read them from the URL on page load, then send them with
              your form submission:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-md bg-neutral-900 p-3 text-xs text-neutral-100">
{`fetch("${baseUrl}/api/leads", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    ad_id: params.get("adpulse_ad"),
    adpulse_sid: params.get("adpulse_sid"),
    name, email, phone,
  }),
});`}
            </pre>
          </div>

          <div>
            <div className="font-medium">3. (Optional) Track impressions</div>
            <p className="mt-1 text-neutral-500">
              Embed the ad&apos;s impression pixel wherever the creative is shown:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-md bg-neutral-900 p-3 text-xs text-neutral-100">
{`<img src="${baseUrl}/api/pixel/AD_ID" width="1" height="1" style="display:none" />`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
