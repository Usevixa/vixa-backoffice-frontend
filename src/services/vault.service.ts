import api from "@/lib/api";
import { UpdateVaultAlertConfigPayload } from "@/types/vault";

export async function getVaults(): Promise<unknown> {
  const response = await api.get("/api/v1/admin/vaults");
  return response?.data;
}

export async function getVaultDetail(vaultId: string): Promise<unknown> {
  const response = await api.get(`/api/v1/admin/vaults/${encodeURIComponent(vaultId)}`);
  return response?.data;
}

export async function getVaultAlertConfig(): Promise<unknown> {
  const response = await api.get("/api/v1/admin/vaults/alert-config");
  return response?.data;
}

export async function updateVaultAlertConfig(
  payload: UpdateVaultAlertConfigPayload
): Promise<unknown> {
  const response = await api.put("/api/v1/admin/vaults/alert-config", payload);
  return response?.data;
}
