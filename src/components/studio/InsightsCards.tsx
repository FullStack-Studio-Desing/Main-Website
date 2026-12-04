// Search, traffic, and ads cards from the client app home, shared by the portal overview and admin client page.
import { Megaphone, Search, Users } from "lucide-react";
import { MiniBars, Sparkline } from "@/components/studio/Charts";
import { BigNumber, Delta, HeroShell, HeroTitle, MiniMetric } from "@/components/studio/home";
import { formatUsd } from "@/lib/portal/format";
import type { InsightsSnapshot } from "@/server/insights/sync";

type CardProps<T> = {
  data: T;
  className?: string;
  chartHeight?: number;
  /** Which site the numbers are for, when a client has several. */
  label?: string;
};

function SiteLabel({ label }: { label?: string }) {
  return label ? <p className="-mb-1 truncate text-xs font-medium text-muted-foreground">{label}</p> : null;
}

export function compact(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : String(value);
}

export function SearchHero({ data, className, chartHeight, label }: CardProps<NonNullable<InsightsSnapshot["search"]>>) {
  return (
    <HeroShell className={className}>
      <SiteLabel label={label} />
      <HeroTitle icon={Search} tone="sky" title="Google Search." right={<Delta value={data.clicksDelta} />} />
      <div className="flex items-end justify-between gap-2">
        <BigNumber value={data.clicks.toLocaleString("en-US")} unit="clicks" />
        <p className="mb-1 text-xs text-muted-foreground">{data.period}</p>
      </div>
      <Sparkline data={data.trend} color="#0ea5e9" height={chartHeight} />
      <div className="flex justify-between gap-3">
        <MiniMetric label="Impressions" value={compact(data.impressions)} />
        <MiniMetric label="CTR" value={`${(data.ctr * 100).toFixed(1)}%`} />
        <MiniMetric label="Avg. position" value={data.position.toFixed(1)} />
      </div>
    </HeroShell>
  );
}

export function TrafficHero({ data, className, chartHeight, label }: CardProps<NonNullable<InsightsSnapshot["traffic"]>>) {
  return (
    <HeroShell className={className}>
      <SiteLabel label={label} />
      <HeroTitle icon={Users} tone="emerald" title="Website traffic." right={<Delta value={data.usersDelta} />} />
      <div className="flex items-end justify-between gap-2">
        <BigNumber value={data.users.toLocaleString("en-US")} unit="visitors" />
        <p className="mb-1 text-xs text-muted-foreground">{data.period}</p>
      </div>
      <Sparkline data={data.trend} color="#10b981" height={chartHeight} />
      <div className="flex justify-between gap-3">
        <MiniMetric label="Sessions" value={compact(data.sessions)} />
        <MiniMetric label="Key events" value={String(data.keyEvents)} />
        <MiniMetric label="Top source" value={data.topSource ?? "—"} />
      </div>
    </HeroShell>
  );
}

export function AdsHero({ data, className, chartHeight, label }: CardProps<NonNullable<InsightsSnapshot["ads"]>>) {
  const usd = (value: number) => formatUsd(value).replace(/\.00$/, "");
  return (
    <HeroShell className={className}>
      <SiteLabel label={label} />
      <HeroTitle icon={Megaphone} tone="violet" title="Paid ads." right={<Delta value={data.leadsDelta} />} />
      <div className="flex items-end justify-between gap-2">
        <BigNumber value={String(data.leads)} unit="leads" />
        <p className="mb-1 text-xs text-muted-foreground">{data.period}</p>
      </div>
      <MiniBars data={data.trend} color="#8b5cf6" height={chartHeight} />
      <div className="flex justify-between gap-3">
        <MiniMetric label="Spend" value={usd(data.spend)} />
        <MiniMetric label="Cost / lead" value={usd(data.costPerLead)} />
        <MiniMetric label="Channels" value={data.platform} />
      </div>
    </HeroShell>
  );
}
