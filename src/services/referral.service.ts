import api from "@/lib/api";
import { UpdateReferralConfigPayload } from "@/types/referral";

const BASE = "/api/v1/admin/referrals";

export async function getReferralSummary(): Promise<unknown> {
  const response = await api.get(`${BASE}/summary`);
  return response?.data;
}

// Query: status, search, page, pageSize
export async function getReferralCashouts(
  params?: Record<string, string | number>
): Promise<unknown> {
  const response = await api.get(`${BASE}/cashouts`, { params });
  return response?.data;
}

export async function getReferralCashout(id: number): Promise<unknown> {
  const response = await api.get(`${BASE}/cashouts/${id}`);
  return response?.data;
}

// The documented endpoint takes no body; the note is sent so the backend can
// store it once supported (an unused body is ignored).
export async function approveReferralCashout(id: number, reason?: string): Promise<unknown> {
  const response = await api.post(`${BASE}/cashouts/${id}/approve`, reason ? { reason } : undefined);
  return response?.data;
}

export async function rejectReferralCashout(id: number, reason: string): Promise<unknown> {
  const response = await api.post(`${BASE}/cashouts/${id}/reject`, { reason });
  return response?.data;
}

// Query: status, referrerUserId, page, pageSize
export async function getReferrals(
  params?: Record<string, string | number>
): Promise<unknown> {
  const response = await api.get(BASE, { params });
  return response?.data;
}

export async function getReferralConfig(): Promise<unknown> {
  const response = await api.get(`${BASE}/config`);
  return response?.data;
}

export async function updateReferralConfig(
  payload: UpdateReferralConfigPayload
): Promise<unknown> {
  const response = await api.put(`${BASE}/config`, payload);
  return response?.data;
}
