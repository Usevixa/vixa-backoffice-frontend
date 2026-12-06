import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  BellRing,
  Eye,
  Loader2,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Vault,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useVaultAlertConfig, useVaultDetail, useVaults } from "@/hooks/useVaultQueries";
import { VaultDetailsSheet } from "@/components/vaults/VaultDetailsSheet";
import { EditAlertConfigDialog } from "@/components/vaults/EditAlertConfigDialog";
import { CopyButton } from "@/components/vaults/CopyButton";
import {
  formatBalance,
  formatCooldown,
  formatDateTime,
  isBelowThreshold,
  truncateMiddle,
} from "@/components/vaults/vaultUtils";
import { VaultSummary } from "@/types/vault";

const TABS = ["vaults", "alerts"] as const;
type Tab = (typeof TABS)[number];

export default function VaultManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : "vaults";

  const vaultsQuery = useVaults();
  const alertQuery = useVaultAlertConfig();

  const [viewing, setViewing] = useState<VaultSummary | null>(null);
  const watchedVaultId = alertQuery.data?.watchedVaultId ?? null;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title">Vault Management</h1>
        <p className="page-description">Custody vault balances, deposit addresses and low-balance alerts</p>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => setSearchParams(v === "vaults" ? {} : { tab: v }, { replace: true })}
      >
        <TabsList>
          <TabsTrigger value="vaults">
            <Vault className="mr-2 h-4 w-4" /> Vaults
          </TabsTrigger>
          <TabsTrigger value="alerts">
            <BellRing className="mr-2 h-4 w-4" /> Low-Balance Alerts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vaults" className="mt-6">
          <VaultsTab query={vaultsQuery} watchedVaultId={watchedVaultId} onView={setViewing} />
        </TabsContent>

        <TabsContent value="alerts" className="mt-6">
          <AlertsTab
            query={alertQuery}
            vaults={vaultsQuery.data?.vaults ?? []}
            onViewVault={setViewing}
          />
        </TabsContent>
      </Tabs>

      <VaultDetailsSheet
        vault={viewing}
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        watchedThresholds={viewing && viewing.id === watchedVaultId ? alertQuery.data?.thresholds : undefined}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vaults tab
// ---------------------------------------------------------------------------

function VaultsTab({
  query,
  watchedVaultId,
  onView,
}: {
  query: ReturnType<typeof useVaults>;
  watchedVaultId: string | null;
  onView: (vault: VaultSummary) => void;
}) {
  const { data, isLoading, isError, isFetching, refetch } = query;
  const vaults = data?.vaults ?? [];
  const providerIssue = data && (data.refused || !data.found);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {isLoading ? "Loading vaults…" : `${vaults.length} vault${vaults.length === 1 ? "" : "s"}`}
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {providerIssue && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-warning" />
          <span>
            {data?.refused ? "The custody provider refused the request." : "The custody provider returned no vaults."}
            {data?.providerMessage && <span className="block text-muted-foreground">{data.providerMessage}</span>}
          </span>
        </div>
      )}

      <div className="content-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Vault</th>
              <th>Vault ID</th>
              <th>Partner ID</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={4} className="py-12">
                  <div className="flex justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                </td>
              </tr>
            )}
            {!isLoading && isError && (
              <tr>
                <td colSpan={4} className="py-12 text-center text-sm">
                  <p className="text-destructive">Failed to load vaults. Please try again.</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
                    <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
                  </Button>
                </td>
              </tr>
            )}
            {!isLoading && !isError && vaults.length === 0 && (
              <tr>
                <td colSpan={4} className="py-12 text-center text-sm text-muted-foreground">
                  No vaults found.
                </td>
              </tr>
            )}
            {!isLoading &&
              !isError &&
              vaults.map((vault) => (
                <tr key={vault.id} className="cursor-pointer" onClick={() => onView(vault)}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <Vault className="h-4 w-4 text-primary" />
                      </div>
                      <span className="text-sm font-medium">{vault.name || "Unnamed vault"}</span>
                      {vault.id === watchedVaultId && (
                        <span title="The low-balance watcher reads this vault">
                          <StatusBadge status="info">Watched</StatusBadge>
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
                      <span title={vault.id}>{truncateMiddle(vault.id, 8)}</span>
                      <CopyButton value={vault.id} label="Copy vault ID" />
                    </span>
                  </td>
                  <td>
                    {vault.partnerId ? (
                      <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
                        <span title={vault.partnerId}>{truncateMiddle(vault.partnerId, 8)}</span>
                        <CopyButton value={vault.partnerId} label="Copy partner ID" />
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="ghost" aria-label={`Actions for ${vault.name}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onView(vault)}>
                          <Eye className="mr-2 h-4 w-4" /> View Balances
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Low-balance alerts tab
// ---------------------------------------------------------------------------

function AlertsTab({
  query,
  vaults,
  onViewVault,
}: {
  query: ReturnType<typeof useVaultAlertConfig>;
  vaults: VaultSummary[];
  onViewVault: (vault: VaultSummary) => void;
}) {
  const { data: config, isLoading, isError, refetch } = query;
  const [editing, setEditing] = useState(false);

  // Live balances of the watched vault, to compare against thresholds.
  const watchedId = config?.watchedVaultId ?? null;
  const watched = useVaultDetail(watchedId);
  const watchedSummary = vaults.find((v) => v.id === watchedId);
  const watchedName = watched.data?.name || watchedSummary?.name;
  const assetFor = (token: string) => watched.data?.assets.find((a) => a.token === token);
  const tokenSuggestions = watched.data?.assets.map((a) => a.token) ?? [];

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !config) {
    return (
      <div className="content-card py-12 text-center text-sm">
        <p className="text-destructive">Failed to load alert settings. Please try again.</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
          <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
        </Button>
      </div>
    );
  }

  const lowCount = config.thresholds.filter((t) => isBelowThreshold(assetFor(t.token), t.minAvailable)).length;

  return (
    <div className="space-y-6">
      {/* Settings summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="metric-card">
          <p className="metric-label">Alerting</p>
          <div className="mt-2">
            <StatusBadge status={config.enabled ? "success" : "neutral"}>
              {config.enabled ? "Enabled" : "Disabled"}
            </StatusBadge>
          </div>
        </div>
        <div className="metric-card">
          <p className="metric-label">Cooldown</p>
          <p className="metric-value mt-1 text-xl">{formatCooldown(config.cooldownMinutes)}</p>
        </div>
        <div className={cn("metric-card", lowCount > 0 && "border-destructive/30")}>
          <p className="metric-label">Tokens Below Threshold</p>
          <p className={cn("metric-value mt-1 text-xl", lowCount > 0 && "text-destructive")}>
            {watched.isLoading ? "…" : `${lowCount} of ${config.thresholds.length}`}
          </p>
        </div>
        <div className="metric-card">
          <p className="metric-label">Watched Vault</p>
          {watchedId ? (
            <button
              type="button"
              className="mt-1 block max-w-full truncate text-left text-sm font-medium text-primary hover:underline"
              onClick={() => onViewVault(watchedSummary ?? { id: watchedId, name: watchedName ?? "", partnerId: "" })}
              title={watchedId}
            >
              {watchedName || truncateMiddle(watchedId, 8)}
            </button>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">Not set</p>
          )}
        </div>
      </div>

      {/* Recipients */}
      <div className="content-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <p className="text-sm font-medium">Alert Recipients</p>
            {config.alertEmails.length ? (
              <div className="flex flex-wrap gap-2">
                {config.alertEmails.map((email) => (
                  <span key={email} className="rounded-full border border-border bg-muted/50 px-3 py-0.5 text-sm">
                    {email}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No recipients — alerts won't be delivered.</p>
            )}
          </div>
          <Button size="sm" onClick={() => setEditing(true)}>
            <Pencil className="mr-2 h-4 w-4" /> Edit Alerts
          </Button>
        </div>
      </div>

      {/* Thresholds */}
      <div className="content-card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Token</th>
              <th className="text-right">Alert Below</th>
              <th className="text-right">Current Available</th>
              <th>Status</th>
              <th>Last Alerted</th>
            </tr>
          </thead>
          <tbody>
            {config.thresholds.length === 0 && (
              <tr>
                <td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">
                  No thresholds configured — no tokens are being watched.
                </td>
              </tr>
            )}
            {config.thresholds.map((t) => {
              const asset = assetFor(t.token);
              const low = isBelowThreshold(asset, t.minAvailable);
              return (
                <tr key={t.token}>
                  <td className="font-mono text-sm font-medium">{t.token}</td>
                  <td className="text-right text-sm tabular-nums">{formatBalance(t.minAvailable, null)}</td>
                  <td className={cn("text-right text-sm font-medium tabular-nums", low && "text-destructive")}>
                    {watched.isLoading ? (
                      <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-muted-foreground" />
                    ) : asset ? (
                      formatBalance(asset.available, asset.availableRaw)
                    ) : (
                      <span className="text-muted-foreground" title="Token not found in the watched vault">
                        —
                      </span>
                    )}
                  </td>
                  <td>
                    {low == null ? (
                      <StatusBadge status="neutral">Unknown</StatusBadge>
                    ) : low ? (
                      <StatusBadge status="error">Low</StatusBadge>
                    ) : (
                      <StatusBadge status="success">OK</StatusBadge>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-sm text-muted-foreground">
                    {t.lastAlertedAtUtc ? formatDateTime(t.lastAlertedAtUtc) : "Not alerting"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <EditAlertConfigDialog
        config={config}
        tokenSuggestions={tokenSuggestions}
        open={editing}
        onOpenChange={setEditing}
      />
    </div>
  );
}
