import api from "@/lib/api";
import { UpdateNotesPayload, ToggleWithdrawalPayload, FlagUserPayload, ToggleTradePayload, LockWalletPayload, UnlockWalletPayload } from "@/types/user";



export async function getUsers(params?: Record<string, string>): Promise<unknown> {
  const response = await api.get("/api/v1/admin/users", { params });
  return response?.data;
}

// Period (optional): today, 24h, 7d, 30d, 90d, all — same values as the dashboard
export async function getUserStats(period?: string): Promise<unknown> {
  const params = period ? { Period: period } : undefined;
  const response = await api.get("/api/v1/admin/users/stats", { params });
  return response?.data;
}

export async function getUserProfile(userId: string): Promise<unknown> {
  const response = await api.get(`/api/v1/admin/users/${userId}/profile`);
  return response?.data;
}


export async function getUserKyc(userId: string): Promise<unknown> {
  const response = await api.get(`/api/v1/admin/users/${userId}/kyc`);
  return response?.data;
}


export async function getUserWallet(userId: string): Promise<unknown> {
  const response = await api.get(`/api/v1/admin/users/${userId}/wallets`);
  return response?.data;
}


export async function getUserActivity(userId: string): Promise<unknown> {
  const response = await api.get(`/api/v1/admin/users/${userId}/activity`);
  return response?.data;
}


export async function getUserNotes(userId: string): Promise<unknown> {
  const response = await api.get(`/api/v1/admin/users/${userId}/notes`);
  return response?.data;
}


export async function updateUserNotes(
  userId: string,
  payload: UpdateNotesPayload
): Promise<unknown> {
  const response = await api.put(`/api/v1/admin/users/${userId}/notes`, payload);
  return response?.data;
}

export async function freezeUserWallets(userId: string): Promise<unknown> {
  const response = await api.post(`/api/v1/admin/users/${userId}/freeze-wallets`, { reason: "Freeze wallet" });
  return response?.data;
}


export async function unfreezeUserWallet(userId: string): Promise<unknown> {
  const response = await api.post(`/api/v1/admin/users/${userId}/unfreeze-wallet`, { reason: "Unfreeze wallet" });
  return response?.data;
}


export async function toggleUserWithdrawal(
  userId: string,
  payload: ToggleWithdrawalPayload
): Promise<unknown> {
  const response = await api.patch(`/api/v1/admin/users/${userId}/withdrawals`, payload);
  return response?.data;
}

export async function flagUser(userId: string, payload: FlagUserPayload): Promise<unknown> {
  const response = await api.patch(`/api/v1/admin/users/${userId}/flag`, payload);
  return response?.data;
}

export async function toggleUserTrade(userId: string, payload: ToggleTradePayload): Promise<unknown> {
  const response = await api.patch(`/api/v1/admin/users/${userId}/can-trade`, payload);
  return response?.data;
}

export async function lockUserWallet(userId: string, payload: LockWalletPayload): Promise<unknown> {
  const response = await api.post(`/api/v1/admin/users/${userId}/lock-wallet`, payload);
  return response?.data;
}

export async function unlockUserWallet(userId: string, payload: UnlockWalletPayload): Promise<unknown> {
  const response = await api.post(`/api/v1/admin/users/${userId}/unlock-wallet`, payload);
  return response?.data;
}
