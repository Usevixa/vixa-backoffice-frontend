// Shared provider fields on vault responses
interface ProviderResult {
  found: boolean;
  refused?: boolean;
  providerMessage?: string | null;
}

// ---------------------------------------------------------------------------
// GET /api/v1/admin/vaults — identity only, no balances
// ---------------------------------------------------------------------------

export interface VaultSummary {
  id: string;
  name: string;
  partnerId: string;
}

export interface VaultListResult extends ProviderResult {
  vaults: VaultSummary[];
}

// ---------------------------------------------------------------------------
// GET /api/v1/admin/vaults/{vaultId} — balances and deposit addresses
// ---------------------------------------------------------------------------

export interface VaultAsset {
  token: string;
  available: number | null;
  pending: number | null;
  availableRaw: string | null;
  pendingRaw: string | null;
  depositAddress: string | null;
}

export interface VaultDetail extends ProviderResult {
  id: string;
  name: string;
  partnerId: string;
  refreshedAtUtc: string | null;
  assets: VaultAsset[];
}

// ---------------------------------------------------------------------------
// GET/PUT /api/v1/admin/vaults/alert-config — low-balance alerts
// ---------------------------------------------------------------------------

export interface AlertThreshold {
  token: string;
  minAvailable: number;
  lastAlertedAtUtc: string | null; // read-only; null = not currently alerting
}

export interface VaultAlertConfig {
  enabled: boolean;
  cooldownMinutes: number;
  alertEmails: string[];
  watchedVaultId: string | null; // read-only
  thresholds: AlertThreshold[];
}

// Whole-object upsert: thresholds sent replace the set.
export interface UpdateVaultAlertConfigPayload {
  enabled: boolean;
  cooldownMinutes: number;
  alertEmails: string[];
  thresholds: { token: string; minAvailable: number }[];
}
