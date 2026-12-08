import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getVaultAlertConfig,
  getVaultDetail,
  getVaults,
  updateVaultAlertConfig,
} from "@/services/vault.service";
import {
  UpdateVaultAlertConfigPayload,
  VaultAlertConfig,
  VaultDetail,
  VaultListResult,
} from "@/types/vault";

// Standard backend envelope: { success, message, data }
interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

function getErrorMessage(err: unknown): string {
  const backendMessage = (err as { response?: { data?: { message?: unknown } } })?.response?.data
    ?.message;
  if (typeof backendMessage === "string" && backendMessage.trim()) {
    return backendMessage;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Something went wrong. Please try again.";
}

const VAULTS_KEY = ["vaults"] as const;
const vaultDetailKey = (id: string | null) => ["vault-detail", id] as const;
const ALERT_CONFIG_KEY = ["vault-alert-config"] as const;

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useVaults() {
  return useQuery({
    queryKey: VAULTS_KEY,
    queryFn: getVaults,
    select: (data: unknown): VaultListResult => {
      const d = (data as ApiEnvelope<Partial<VaultListResult>>)?.data;
      return {
        found: d?.found ?? false,
        refused: d?.refused ?? false,
        providerMessage: d?.providerMessage ?? null,
        vaults: d?.vaults ?? [],
      };
    },
  });
}

export function useVaultDetail(vaultId: string | null, enabled = true) {
  return useQuery({
    queryKey: vaultDetailKey(vaultId),
    queryFn: () => getVaultDetail(vaultId as string),
    enabled: enabled && !!vaultId,
    select: (data: unknown): VaultDetail | undefined => {
      const d = (data as ApiEnvelope<Partial<VaultDetail>>)?.data;
      if (!d) return undefined;
      return {
        found: d.found ?? false,
        refused: d.refused ?? false,
        providerMessage: d.providerMessage ?? null,
        id: d.id ?? (vaultId as string),
        name: d.name ?? "",
        partnerId: d.partnerId ?? "",
        refreshedAtUtc: d.refreshedAtUtc ?? null,
        assets: d.assets ?? [],
      };
    },
  });
}

export function useVaultAlertConfig() {
  return useQuery({
    queryKey: ALERT_CONFIG_KEY,
    queryFn: getVaultAlertConfig,
    select: (data: unknown): VaultAlertConfig | undefined => {
      const d = (data as ApiEnvelope<Partial<VaultAlertConfig>>)?.data;
      if (!d) return undefined;
      return {
        enabled: d.enabled ?? false,
        cooldownMinutes: d.cooldownMinutes ?? 0,
        alertEmails: d.alertEmails ?? [],
        watchedVaultId: d.watchedVaultId ?? null,
        thresholds: d.thresholds ?? [],
      };
    },
  });
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useUpdateVaultAlertConfig(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateVaultAlertConfigPayload) => updateVaultAlertConfig(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ALERT_CONFIG_KEY });
      toast.success((data as ApiEnvelope<unknown>)?.message || "Alert settings saved");
      onSuccess?.();
    },
    // 400s name the failing field (invalid email, cooldown range, duplicate token…)
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
