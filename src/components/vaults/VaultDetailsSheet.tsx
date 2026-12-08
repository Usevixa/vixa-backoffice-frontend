import React from "react";
import { AlertTriangle, Loader2, RefreshCw, Vault } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils";
import { useVaultDetail } from "@/hooks/useVaultQueries";
import { AlertThreshold, VaultSummary } from "@/types/vault";
import { CopyButton } from "./CopyButton";
import {
  formatBalance,
  formatDateTime,
  isBelowThreshold,
  numericBalance,
  truncateMiddle,
} from "./vaultUtils";

function DetailRow({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="font-medium text-sm break-all">{value ?? "—"}</div>
    </div>
  );
}

interface VaultDetailsSheetProps {
  vault: VaultSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Set when this vault is the one the low-balance watcher reads.
  watchedThresholds?: AlertThreshold[];
}

export function VaultDetailsSheet({ vault, open, onOpenChange, watchedThresholds }: VaultDetailsSheetProps) {
  const { data: detail, isLoading, isError, isFetching, refetch } = useVaultDetail(vault?.id ?? null, open);
  const isWatched = !!watchedThresholds;
  const thresholdFor = (token: string) => watchedThresholds?.find((t) => t.token === token);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[700px] sm:max-w-[700px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Vault Details</SheetTitle>
        </SheetHeader>

        {!vault ? null : (
          <div className="mt-6 space-y-6">
            {/* Summary card */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Vault className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-base">{detail?.name || vault.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Balances read {formatDateTime(detail?.refreshedAtUtc)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isWatched && <StatusBadge status="info">Watched</StatusBadge>}
                  <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                    <RefreshCw className={cn("mr-2 h-3.5 w-3.5", isFetching && "animate-spin")} />
                    Refresh
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border">
                <DetailRow
                  label="Vault ID"
                  value={
                    <span className="flex items-center gap-1 font-mono text-xs">
                      {vault.id} <CopyButton value={vault.id} label="Copy vault ID" />
                    </span>
                  }
                />
                <DetailRow
                  label="Partner ID"
                  value={
                    vault.partnerId ? (
                      <span className="flex items-center gap-1 font-mono text-xs">
                        {vault.partnerId} <CopyButton value={vault.partnerId} label="Copy partner ID" />
                      </span>
                    ) : null
                  }
                />
              </div>
            </div>

            {/* Assets */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Balances</h4>

              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : isError ? (
                <div className="rounded-lg border border-destructive/30 p-4 text-center text-sm">
                  <p className="text-destructive">Failed to load balances.</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
                    <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
                  </Button>
                </div>
              ) : detail && (!detail.found || detail.refused) ? (
                <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-4 text-sm">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-warning" />
                  <span>
                    {detail.refused ? "The provider refused this request." : "This vault wasn't found at the provider."}
                    {detail.providerMessage && (
                      <span className="block text-muted-foreground">{detail.providerMessage}</span>
                    )}
                  </span>
                </div>
              ) : !detail?.assets.length ? (
                <p className="rounded-lg border border-border py-8 text-center text-sm text-muted-foreground">
                  No assets in this vault.
                </p>
              ) : (
                <div className="content-card overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Token</th>
                        <th className="text-right">Available</th>
                        <th className="text-right">Pending</th>
                        <th>Deposit Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.assets.map((asset) => {
                        const threshold = thresholdFor(asset.token);
                        const low = threshold ? isBelowThreshold(asset, threshold.minAvailable) : null;
                        const pending = numericBalance(asset.pending, asset.pendingRaw);
                        return (
                          <tr key={asset.token}>
                            <td>
                              <span className="font-mono text-sm font-medium">{asset.token}</span>
                              {threshold && (
                                <span className="block text-xs text-muted-foreground">
                                  Alert below {formatBalance(threshold.minAvailable, null)}
                                </span>
                              )}
                            </td>
                            <td className="text-right">
                              <span className={cn("text-sm font-medium tabular-nums", low && "text-destructive")}>
                                {formatBalance(asset.available, asset.availableRaw)}
                              </span>
                              {low && (
                                <span className="block">
                                  <StatusBadge status="error">Low</StatusBadge>
                                </span>
                              )}
                            </td>
                            <td
                              className={cn(
                                "text-right text-sm tabular-nums",
                                pending ? "text-warning" : "text-muted-foreground",
                              )}
                            >
                              {formatBalance(asset.pending, asset.pendingRaw)}
                            </td>
                            <td>
                              {asset.depositAddress ? (
                                <span className="flex items-center gap-1">
                                  <span className="font-mono text-xs" title={asset.depositAddress}>
                                    {truncateMiddle(asset.depositAddress)}
                                  </span>
                                  <CopyButton value={asset.depositAddress} label={`Copy ${asset.token} deposit address`} />
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
