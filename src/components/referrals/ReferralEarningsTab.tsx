import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatUsd } from "@/components/campaign/format";
import { ReferralSummary } from "@/types/referral";

function Bar({ label, value, max, className }: { label: string; value: number; max: number; className?: string }) {
  const width = max > 0 ? Math.min(100, (100 * Math.max(0, value)) / max) : 0;
  return (
    <div className="grid grid-cols-[96px_1fr_auto] items-center gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full bg-primary", className)} style={{ width: `${width}%` }} />
      </div>
      <span className="min-w-[88px] text-right font-semibold tabular-nums">{formatUsd(value)}</span>
    </div>
  );
}

interface ReferralEarningsTabProps {
  summary: ReferralSummary | undefined;
  isLoading: boolean;
}

export function ReferralEarningsTab({ summary: s, isLoading }: ReferralEarningsTabProps) {
  if (isLoading) {
    return (
      <div className="content-card flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!s) {
    return (
      <div className="content-card py-12 text-center text-sm text-muted-foreground">
        No earnings data available.
      </div>
    );
  }

  const balanceMax = Math.max(s.earnedUsd, s.availableUsd, s.pendingUsd, s.paidUsd);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="content-card">
        <div className="content-card-header">
          <div>
            <h3 className="content-card-title">Referrer Balances</h3>
            <p className="text-xs text-muted-foreground">What referrers have earned and where it is now</p>
          </div>
        </div>
        <div className="space-y-3 p-5">
          <Bar label="Earned" value={s.earnedUsd} max={balanceMax} />
          <Bar label="Available" value={s.availableUsd} max={balanceMax} />
          <Bar label="Pending" value={s.pendingUsd} max={balanceMax} className="bg-warning" />
          <Bar label="Paid" value={s.paidUsd} max={balanceMax} className="bg-success" />
          <p className="pt-2 text-xs text-muted-foreground">
            Available = earned − pending − paid. Pending covers cash-outs in review or being paid.
          </p>
        </div>
      </div>

      <div className="content-card">
        <div className="content-card-header">
          <div>
            <h3 className="content-card-title">Fee Split</h3>
            <p className="text-xs text-muted-foreground">VIXA's fees on withdrawals by referred customers</p>
          </div>
        </div>
        <div className="space-y-3 p-5">
          <Bar label="Gross fee" value={s.grossFeeUsd} max={s.grossFeeUsd} />
          <Bar label="Referrers" value={s.commissionUsd} max={s.grossFeeUsd} className="bg-warning" />
          <Bar label="VIXA net" value={s.vixaNetUsd} max={s.grossFeeUsd} className="bg-success" />
          <p className="pt-2 text-xs text-muted-foreground">Gross fee = referrers' commission + VIXA net.</p>
        </div>
      </div>
    </div>
  );
}
