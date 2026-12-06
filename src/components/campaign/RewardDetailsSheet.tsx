import React from "react";
import { Gift, Pencil, Users } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useRewardEnrolmentCounts } from "@/hooks/useCampaignQueries";
import { Reward } from "@/types/campaign";
import { formatDateTime, formatNgn, formatUsd } from "./format";
import { ENROLMENT_STATUSES, ENROLMENT_STATUS_VALUES } from "./enrolmentStatus";

const nf = new Intl.NumberFormat("en-US");

function DetailRow({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium text-sm break-all">{value ?? "—"}</p>
    </div>
  );
}

interface RewardDetailsSheetProps {
  reward: Reward | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onViewEnrolments: () => void;
  onEdit: () => void;
}

export function RewardDetailsSheet({
  reward,
  open,
  onOpenChange,
  onViewEnrolments,
  onEdit,
}: RewardDetailsSheetProps) {
  // Only fetch counts while the sheet is open.
  const counts = useRewardEnrolmentCounts(open && reward ? reward.id : null, ENROLMENT_STATUS_VALUES);
  const s = reward?.settings;

  const countValue = (key: string) => {
    const c = counts[key];
    return c == null ? "…" : nf.format(c);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[600px] sm:max-w-[600px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Reward Details</SheetTitle>
        </SheetHeader>

        {!reward || !s ? (
          <p className="mt-6 text-sm text-muted-foreground">No reward data available.</p>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Summary card */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Gift className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-base">{reward.name}</p>
                    <p className="text-sm text-muted-foreground">{reward.description}</p>
                  </div>
                </div>
                <StatusBadge status={s.enabled ? "success" : "neutral"}>
                  {s.enabled ? "Enabled" : "Disabled"}
                </StatusBadge>
              </div>
              <div className="flex gap-2 pt-3 border-t border-border">
                <Button size="sm" onClick={onViewEnrolments}>
                  <Users className="mr-2 h-4 w-4" /> View Enrolments
                </Button>
                <Button size="sm" variant="outline" onClick={onEdit}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit Reward
                </Button>
              </div>
            </div>

            {/* Enrolment summary */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Enrolments
              </h4>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="text-lg font-semibold tabular-nums">{countValue("all")}</p>
                </div>
                {ENROLMENT_STATUSES.map((st) => (
                  <div key={st.value} className="rounded-lg border border-border p-3">
                    <p className="text-xs text-muted-foreground">{st.label}</p>
                    <p className="text-lg font-semibold tabular-nums">{countValue(st.value)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Rules */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Rules
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <DetailRow label="Target Spend" value={formatUsd(s.targetUsd)} />
                <DetailRow label="Bonus Amount" value={formatNgn(s.bonusNgn)} />
                <DetailRow label="Qualifying Window" value={`${s.windowDays} day${s.windowDays === 1 ? "" : "s"}`} />
                <DetailRow label="Launch Date" value={formatDateTime(s.launchAtUtc)} />
              </div>
            </div>

            {/* Payout */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Payout
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <DetailRow label="Payout Coin" value={s.payoutCoin} />
                <DetailRow label="Payout Chain" value={s.payoutChain} />
              </div>
            </div>

            {/* Audit */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Last Update
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <DetailRow label="Updated At" value={formatDateTime(s.updatedAtUtc)} />
                <DetailRow
                  label="Updated By"
                  value={s.updatedByAdminId ? <span className="font-mono text-xs">{s.updatedByAdminId}</span> : null}
                />
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
