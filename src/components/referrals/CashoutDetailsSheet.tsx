import React from "react";
import { AlertTriangle, CheckCircle, RefreshCw, XCircle } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils";
import { useReferralCashout } from "@/hooks/useReferralQueries";
import { formatDateTime, formatUsd } from "@/components/campaign/format";
import { ReferralCashout } from "@/types/referral";
import { cashoutStatusLabel, cashoutStatusVariant } from "./referralStatus";
import { ReviewAction } from "./ReviewCashoutDialog";

function DetailRow({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="font-medium text-sm break-all">{value || "—"}</div>
    </div>
  );
}

function RefRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <p className="text-xs text-muted-foreground w-36 flex-shrink-0">{label}</p>
      <p className="font-mono text-xs text-right break-all">{value || "—"}</p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{children}</h4>;
}

const fiatFormat = (amount: number, currency: string | null) =>
  `${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency ?? ""}`.trim();

interface CashoutDetailsSheetProps {
  // Row clicked in the list; shown straight away while the detail loads.
  cashout: ReferralCashout | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReview: (cashout: ReferralCashout, action: ReviewAction) => void;
}

export function CashoutDetailsSheet({ cashout, open, onOpenChange, onReview }: CashoutDetailsSheetProps) {
  const { data, isError, isFetching, refetch } = useReferralCashout(cashout?.id ?? null, open);
  const c = data ?? cashout;
  const status = c?.status?.toUpperCase();
  const isPendingReview = status === "PENDING_REVIEW";
  const inPayout = status === "APPROVED" || status === "PROCESSING";
  const hasPayout = !!(c?.ycPayoutId || c?.paymentReference || c?.fiatAmount != null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[700px] sm:max-w-[700px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Cash-out Details</SheetTitle>
        </SheetHeader>

        <div className="mt-6">
          {!c ? (
            <p className="text-sm text-muted-foreground">No cash-out data available.</p>
          ) : (
            <div className="space-y-6">
              {/* Summary Card */}
              <div className="rounded-lg border border-border p-4 text-center space-y-2">
                <p className="text-xs text-muted-foreground">Cash-out Amount</p>
                <p className="text-3xl font-bold">{formatUsd(c.amountUsd)}</p>
                {c.fiatAmount != null && (
                  <p className="text-sm text-muted-foreground">
                    Bank received {fiatFormat(c.fiatAmount, c.fiatCurrency)}
                    {c.rate != null && <span className="ml-1">at {c.rate.toLocaleString("en-US")}</span>}
                  </p>
                )}
                <p className="text-xs text-muted-foreground font-mono">{c.reference}</p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <StatusBadge status={cashoutStatusVariant(c.status)}>{cashoutStatusLabel(c.status)}</StatusBadge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-muted-foreground"
                    onClick={() => refetch()}
                    disabled={isFetching}
                  >
                    <RefreshCw className={cn("mr-1 h-3 w-3", isFetching && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
                {inPayout && (
                  <p className="text-xs text-muted-foreground">
                    Payout in progress. Refresh to see it move to Paid or Failed.
                  </p>
                )}
                {isError && <p className="text-xs text-destructive">Couldn't load the latest details.</p>}
              </div>

              {/* Payout problem */}
              {c.payoutError && (
                <div className="alert-card alert-card-error">
                  <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Payout failed</p>
                    <p className="text-xs text-muted-foreground">{c.payoutError}</p>
                  </div>
                </div>
              )}

              {/* Review Decision — only while pending review */}
              {isPendingReview && (
                <div className="rounded-lg border border-warning/40 bg-warning/5 p-4 space-y-3">
                  <h4 className="text-sm font-semibold text-warning uppercase tracking-wide">Review Decision</h4>
                  <p className="text-xs text-muted-foreground">
                    Check the bank account belongs to the customer. Approving pays out straight away; rejecting
                    returns the amount to their balance.
                  </p>
                  <div className="flex gap-3">
                    <Button
                      className="flex-1 bg-success hover:bg-success/90 text-success-foreground"
                      onClick={() => onReview(c, "approve")}
                    >
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Approve
                    </Button>
                    <Button variant="destructive" className="flex-1" onClick={() => onReview(c, "reject")}>
                      <XCircle className="mr-2 h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              )}

              {/* Customer */}
              <div className="space-y-3">
                <SectionTitle>Customer</SectionTitle>
                <div className="grid grid-cols-2 gap-4">
                  <DetailRow label="Full Name" value={c.referrerName} />
                  <DetailRow label="Phone" value={c.referrerPhone} />
                  <DetailRow label="Available at Request" value={formatUsd(c.availableAtSubmitUsd)} />
                  <DetailRow label="Requested" value={formatDateTime(c.createdAtUtc)} />
                </div>
              </div>

              {/* Bank account */}
              <div className="space-y-3">
                <SectionTitle>Payment Details</SectionTitle>
                <div className="grid grid-cols-2 gap-4">
                  <DetailRow label="Bank" value={c.bankName} />
                  <DetailRow label="Account Number" value={c.accountNumber} />
                  <DetailRow label="Account Name" value={c.accountName} />
                </div>
              </div>

              {/* Review information — once reviewed */}
              {c.reviewedAtUtc && (
                <div className="space-y-3">
                  <SectionTitle>Review Information</SectionTitle>
                  <div className="grid grid-cols-2 gap-4">
                    <DetailRow label="Reviewed By" value={c.reviewedByAdminId} />
                    <DetailRow label="Reviewed At" value={formatDateTime(c.reviewedAtUtc)} />
                    {c.rejectionReason && (
                      <div className="col-span-2">
                        <DetailRow label="Rejection Reason" value={c.rejectionReason} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* References */}
              <div className="space-y-3">
                <SectionTitle>References</SectionTitle>
                <div className="rounded-lg border border-border p-3 space-y-2">
                  <RefRow label="Cash-out Reference" value={c.reference} />
                  <RefRow label="User ID" value={c.referrerUserId} />
                  {hasPayout && (
                    <>
                      <RefRow label="Payout ID" value={c.ycPayoutId} />
                      <RefRow label="Payment Reference" value={c.paymentReference} />
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
