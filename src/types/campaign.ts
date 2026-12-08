// ---------------------------------------------------------------------------
// Welcome bonus (GET/PUT /api/v1/admin/welcome-bonus)
// ---------------------------------------------------------------------------

// Settings from GET /api/v1/admin/welcome-bonus → data
export interface WelcomeBonusSettings {
  enabled: boolean;
  launchAtUtc: string;
  targetUsd: number;
  bonusNgn: number;
  windowDays: number;
  payoutCoin: string;
  payoutChain: string;
  updatedAtUtc: string | null;
  updatedByAdminId: string | null;
}

// Body for PUT /api/v1/admin/welcome-bonus
export interface UpdateWelcomeBonusPayload {
  enabled: boolean;
  launchAtUtc: string;
  targetUsd: number;
  bonusNgn: number;
  windowDays: number;
}

// ---------------------------------------------------------------------------
// Rewards (UI model)
// ---------------------------------------------------------------------------

// Each reward type the backend exposes. Add a new member here when the
// backend ships another reward, then register it in useCampaignQueries.
export type RewardId = "welcome-bonus";

// A reward row in the Rewards table. Each reward type currently has its
// own settings endpoint, so rows are assembled from the reward registry.
export interface Reward {
  id: RewardId;
  name: string;
  description: string;
  settings: WelcomeBonusSettings;
}

// ---------------------------------------------------------------------------
// Enrolments (GET /api/v1/admin/welcome-bonus/enrolments)
// ---------------------------------------------------------------------------

// List item from GET /api/v1/admin/welcome-bonus/enrolments → data.items[]
export interface RewardEnrolment {
  id: number;
  userId: string;
  customerName: string | null;
  phoneNumber: string | null;
  status: string;
  enrolledAtUtc: string;
  expiresAtUtc: string | null;
  targetUsd: number;
  bonusNgn: number;
  cumulativeUsd: number;
  progressPct: number;
  amountLeftUsd: number;
  maturedAtUtc: string | null;
  payoutUsdt: number | null;
  payoutSeqId: string | number | null;
  ycSendId: string | null;
  txHash: string | null;
  paidAtUtc: string | null;
}

// Paginated list result extracted from the response envelope
export interface RewardEnrolmentListResult {
  items: RewardEnrolment[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

// Query filters for the enrolments list
export interface RewardEnrolmentsFilter {
  status?: string;
  pageNumber?: number;
  pageSize?: number;
}
