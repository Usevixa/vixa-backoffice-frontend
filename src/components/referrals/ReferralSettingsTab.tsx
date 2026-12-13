import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useReferralConfig } from "@/hooks/useReferralQueries";
import { formatDateTime, formatUsd } from "@/components/campaign/format";
import { EditReferralConfigDialog } from "./EditReferralConfigDialog";
import { formatDays, formatRate, splitEmails } from "./referralFormat";

function DetailRow({ label, value, hint }: { label: string; value?: React.ReactNode; hint?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="font-medium text-sm">{value ?? "—"}</div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{children}</h4>;
}

export function ReferralSettingsTab() {
  const { data: c, isLoading, isError, refetch } = useReferralConfig();
  const [editing, setEditing] = useState(false);

  if (isLoading) {
    return (
      <div className="content-card flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !c) {
    return (
      <div className="content-card py-12 text-center text-sm text-destructive">
        Failed to load the referral settings.{" "}
        <button type="button" className="underline" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const emails = splitEmails(c.adminAlertEmailsCsv);

  return (
    <div className="content-card">
      <div className="content-card-header">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="content-card-title">Programme Settings</h3>
            <StatusBadge status={c.enabled ? "success" : "neutral"}>{c.enabled ? "On" : "Off"}</StatusBadge>
          </div>
          <p className="text-xs text-muted-foreground">
            Last changed {formatDateTime(c.updatedAtUtc)}
            {c.updatedByAdminId && ` by ${c.updatedByAdminId}`}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
          <Pencil className="mr-2 h-4 w-4" /> Edit Settings
        </Button>
      </div>

      <div className="space-y-6 p-5">
        <div className="space-y-3">
          <SectionTitle>Earnings</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DetailRow
              label="Share in First Period"
              value={formatRate(c.tier1Rate)}
              hint={`First ${formatDays(c.tier1Days)}`}
            />
            <DetailRow label="Share After That" value={formatRate(c.tier2Rate)} />
            <DetailRow label="Total Earning Period" value={formatDays(c.earningDays)} hint="From activation" />
            <DetailRow label="Days to Pass Verification" value={formatDays(c.activationWindowDays, "No limit")} />
          </div>
        </div>

        <div className="space-y-3">
          <SectionTitle>Cash-outs</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DetailRow label="Minimum Cash-out" value={formatUsd(c.minCashoutUsd)} />
            <div className="sm:col-span-1 lg:col-span-3">
              <DetailRow
                label="Alert Emails"
                value={
                  emails.length ? (
                    <div className="mt-0.5 flex flex-wrap gap-1.5">
                      {emails.map((e) => (
                        <span key={e} className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-xs font-normal">
                          {e}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">None</span>
                  )
                }
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <SectionTitle>Share Message</SectionTitle>
          <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm">{c.shareMessageTemplate || "—"}</p>
        </div>

        <p className="text-xs text-muted-foreground">
          Rate and day changes apply to referrals that become active afterwards.
        </p>
      </div>

      <EditReferralConfigDialog config={c} open={editing} onOpenChange={setEditing} />
    </div>
  );
}
