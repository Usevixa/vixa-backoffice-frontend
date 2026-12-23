// User shape from GET /api/v1/admin/users
export interface User {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  kycStatus: string;
  riskLevel: string;
  walletStatus: string;
  ngnBalance: number;
  usdtBalance: number;
  joinedAt: string;
  isFlagged: boolean;
  canWithdraw: boolean;
  canTrade?: boolean;
}

// Note shape from GET /api/v1/admin/users/{userId}/notes → data.notes[]
export interface UserNote {
  id: number;
  noteText: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

// Query params for GET /api/v1/admin/users
export interface UsersFilter {
  Search?: string;
  KycStatus?: string;
  RiskLevel?: string;
  WalletStatus?: string;
  DateFrom?: string;
  DateTo?: string;
}

// Payload for PUT /api/v1/admin/users/{userId}/notes
export interface UpdateNotesPayload {
  notes: string;
}

// Payload for POST /api/v1/admin/users/{userId}/withderawal
export interface ToggleWithdrawalPayload {
  enabled: boolean;
  reason: string;
}

// Payload for POST /api/v1/admin/users/{userId}/flag
export interface FlagUserPayload {
  isFlagged: boolean;
  reason: string;
}

// Payload for PATCH /api/v1/admin/users/{userId}/can-trade
export interface ToggleTradePayload {
  enabled: boolean;
}

// Payload for POST /api/v1/admin/users/{userId}/lock-wallet
export interface LockWalletPayload {
  reason: string;
}

// Payload for POST /api/v1/admin/users/{userId}/unlock-wallet
export interface UnlockWalletPayload {
  reason: string;
}

// Counts from GET /api/v1/admin/users/stats → data
export interface UserStats {
  totalUsers: number;
  verifiedUsers: number;
  verifiedRate: number;
  activeUsers: number;
  newUsersInPeriod: number;
  frozenWalletUsers: number;
  flaggedUsers: number;
  period: string;
}
