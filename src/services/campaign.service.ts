import api from "@/lib/api";
import { UpdateWelcomeBonusPayload } from "@/types/campaign";

// ---------------------------------------------------------------------------
// Welcome bonus
// ---------------------------------------------------------------------------

export async function getWelcomeBonus(): Promise<unknown> {
  const response = await api.get("/api/v1/admin/welcome-bonus");
  return response?.data;
}

export async function updateWelcomeBonus(
  payload: UpdateWelcomeBonusPayload
): Promise<unknown> {
  const response = await api.put("/api/v1/admin/welcome-bonus", payload);
  return response?.data;
}

export async function getWelcomeBonusEnrolments(
  params?: Record<string, string | number>
): Promise<unknown> {
  const response = await api.get("/api/v1/admin/welcome-bonus/enrolments", { params });
  return response?.data;
}
