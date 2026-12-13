import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApproveCashout, useRejectCashout } from "@/hooks/useReferralQueries";
import { formatUsd } from "@/components/campaign/format";
import { ReferralCashout } from "@/types/referral";

const REASON_MAX = 500;

export type ReviewAction = "approve" | "reject";

interface ReviewCashoutDialogProps {
  cashout: ReferralCashout | null;
  action: ReviewAction | null;
  onOpenChange: (open: boolean) => void;
}

export function ReviewCashoutDialog({ cashout, action, onOpenChange }: ReviewCashoutDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const open = !!cashout && !!action;

  useEffect(() => {
    if (open) {
      setReason("");
      setError(null);
    }
  }, [open, action]);

  const close = () => onOpenChange(false);
  const approveMutation = useApproveCashout(close);
  const rejectMutation = useRejectCashout(close);
  const isPending = approveMutation.isPending || rejectMutation.isPending;
  const isReject = action === "reject";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashout) return;
    const trimmed = reason.trim();
    if (isReject) {
      if (!trimmed) {
        setError("A reason is required to reject a cash-out.");
        return;
      }
      rejectMutation.mutate({ id: cashout.id, reason: trimmed });
    } else {
      approveMutation.mutate({ id: cashout.id, reason: trimmed || undefined });
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (isPending) return; // don't close mid-request
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isReject ? "Reject Cash-out" : "Approve Cash-out"}</DialogTitle>
          <DialogDescription>
            {isReject
              ? "The amount goes back to the customer's available balance, and they are told the reason."
              : "The bank payout starts straight away and can't be stopped from here."}
          </DialogDescription>
        </DialogHeader>

        {cashout && (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Reference</p>
                <p className="font-mono text-xs break-all">{cashout.reference}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="font-semibold">{formatUsd(cashout.amountUsd)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Customer</p>
                <p>{cashout.referrerName || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pay to</p>
                <p>{cashout.bankName || "—"}</p>
                <p className="text-xs text-muted-foreground">
                  {cashout.accountNumber || "—"} · {cashout.accountName || "—"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-reason">{isReject ? "Reason *" : "Reason (optional)"}</Label>
              <Textarea
                id="review-reason"
                rows={3}
                maxLength={REASON_MAX}
                placeholder={
                  isReject
                    ? "For example: Account name does not match the customer."
                    : "For example: Bank details checked against KYC."
                }
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setError(null);
                }}
                autoFocus
              />
              <div className="flex justify-between gap-3 text-xs text-muted-foreground">
                <span>{isReject ? "The customer sees this reason." : "Kept with the review for the audit trail."}</span>
                <span className="tabular-nums">
                  {reason.length}/{REASON_MAX}
                </span>
              </div>
              {error && <p className="text-xs text-destructive">{error}</p>}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={isReject ? "destructive" : "default"}
                className={isReject ? undefined : "bg-success hover:bg-success/90 text-success-foreground"}
                disabled={isPending}
              >
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isReject ? "Reject cash-out" : `Approve and pay ${formatUsd(cashout.amountUsd)}`}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
