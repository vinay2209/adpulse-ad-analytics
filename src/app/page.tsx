import Link from "next/link";
import { MousePointerClick, Users, BarChart3, Zap } from "lucide-react";

const FEATURES = [
  {
    icon: MousePointerClick,
    title: "Real click tracking",
    body: "Every ad gets a unique tracking link. Point Google, Meta, or TikTok's final URL at it and every click is logged before the visitor reaches your page.",
  },
  {
    icon: Users,
    title: "Lead attribution",
    body: "Leads captured on your landing page are matched back to the exact ad and campaign that drove them — no ad-platform login required.",
  },
  {
    icon: BarChart3,
    title: "Live dashboards",
    body: "Impressions, clicks, CTR, leads, and conversion rate, broken down by campaign and ad, updated as events come in.",
  },
  {
    icon: Zap,
    title: "Deploy in minutes",
    body: "One Next.js app, one Postgres database. Deploy free on Vercel + Supabase and it's live.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-lg font-semibold tracking-tight">AdPulse</span>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Get started free
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16 text-center sm:py-24">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Know which ads are actually working.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-neutral-500">
          AdPulse tracks every click your ads get and every lead they generate, in one
          dashboard — across Google, Meta, TikTok, and LinkedIn.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Create free workspace
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Log in
          </Link>
        </div>

        <div className="mt-20 grid grid-cols-1 gap-6 text-left sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800"
            >
              <Icon size={20} className="text-neutral-500" />
              <h3 className="mt-3 font-medium">{title}</h3>
              <p className="mt-1 text-sm text-neutral-500">{body}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="mt-auto px-6 py-6 text-center text-xs text-neutral-400">
        AdPulse — self-hosted ad analytics.
      </footer>
    </div>
  );
}
