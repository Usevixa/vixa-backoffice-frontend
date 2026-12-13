import { useSearchParams } from "react-router-dom";
import { AlertTriangle, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  useReferralCashoutCount,
  useReferralConfig,
  useReferralSummary,
} from "@/hooks/useReferralQueries";
import { formatUsd } from "@/components/campaign/format";
import { CashoutsTab } from "@/components/referrals/CashoutsTab";
import { ReferralsListTab } from "@/components/referrals/ReferralsListTab";
import { ReferralEarningsTab } from "@/components/referrals/ReferralEarningsTab";
import { ReferralSettingsTab } from "@/components/referrals/ReferralSettingsTab";

const TABS = ["cashouts", "referrals", "earnings", "settings"] as const;
type Tab = (typeof TABS)[number];

const nf = new Intl.NumberFormat("en-US");

export default function CampaignReferrals() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : "cashouts";

  const summaryQuery = useReferralSummary();
  const { data: config } = useReferralConfig();
  const { data: pendingCount = 0 } = useReferralCashoutCount("PENDING_REVIEW");
  const s = summaryQuery.data;

  // Switching tab drops the other tab's filters.
  const goTo = (next: Tab) => setSearchParams(next === "cashouts" ? {} : { tab: next });

  const reviewQueue = () => setSearchParams({});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="page-header">
          <h1 className="page-title">Referrals</h1>
          <p className="page-description">
            Referral programme: earnings, cash-out reviews and settings
          </p>
        </div>
        {config && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div
              className={cn(
                "h-2 w-2 rounded-full",
                config.enabled ? "bg-success animate-pulse" : "bg-muted-foreground",
              )}
            />
            Programme {config.enabled ? "on" : "off"} · Min cash-out {formatUsd(config.minCashoutUsd)}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="metric-card">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <p className="metric-label">Total Referrals</p>
          </div>
          <p className="metric-value mt-1">{s ? nf.format(s.referrals) : "—"}</p>
          {s && <p className="text-xs text-muted-foreground mt-1">{nf.format(s.active)} active</p>}
        </div>
        <div className="metric-card border-warning/30">
          <p className="metric-label">Pending Cash-outs</p>
          <p className="metric-value mt-1 text-warning">{s ? formatUsd(s.pendingUsd) : "—"}</p>
          {pendingCount > 0 && (
            <p className="text-xs text-muted-foreground mt-1">{nf.format(pendingCount)} awaiting review</p>
          )}
        </div>
        <div className="metric-card border-primary/30">
          <p className="metric-label">Owed to Referrers</p>
          <p className="metric-value mt-1">{s ? formatUsd(s.owedUsd) : "—"}</p>
          {s && <p className="text-xs text-muted-foreground mt-1">{formatUsd(s.availableUsd)} available to cash out</p>}
        </div>
        <div className="metric-card border-success/30">
          <p className="metric-label">Paid to Banks</p>
          <p className="metric-value mt-1 text-success">{s ? formatUsd(s.paidUsd) : "—"}</p>
          {s && <p className="text-xs text-muted-foreground mt-1">of {formatUsd(s.earnedUsd)} earned</p>}
        </div>
      </div>

      {summaryQuery.isError && (
        <p className="text-xs text-destructive">
          Couldn't load the referral summary.{" "}
          <button type="button" className="underline" onClick={() => summaryQuery.refetch()}>
            Retry
          </button>
        </p>
      )}

      {/* Review alert */}
      {pendingCount > 0 && tab !== "cashouts" && (
        <div className="alert-card alert-card-warning">
          <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              {nf.format(pendingCount)} cash-out{pendingCount === 1 ? "" : "s"} waiting for review
            </p>
            <p className="text-xs text-muted-foreground">Customers are waiting to be paid</p>
          </div>
          <Button size="sm" variant="outline" onClick={reviewQueue}>
            Review Now
          </Button>
        </div>
      )}

      <Tabs value={tab} onValueChange={(v) => goTo(v as Tab)} className="space-y-6">
        <TabsList>
          <TabsTrigger value="cashouts" className="relative">
            Cash-outs
            {pendingCount > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning px-1 text-xs text-warning-foreground">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="referrals">Referrals</TabsTrigger>
          <TabsTrigger value="earnings">Earnings</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="cashouts" className="space-y-4">
          <CashoutsTab />
        </TabsContent>
        <TabsContent value="referrals" className="space-y-4">
          <ReferralsListTab />
        </TabsContent>
        <TabsContent value="earnings" className="space-y-4">
          <ReferralEarningsTab summary={s} isLoading={summaryQuery.isLoading} />
        </TabsContent>
        <TabsContent value="settings" className="space-y-4">
          <ReferralSettingsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
