type Variant = "success" | "warning" | "error" | "info" | "neutral";

export const CASHOUT_STATUSES = [
  { value: "PENDING_REVIEW", label: "Pending Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PAID", label: "Paid" },
  { value: "REJECTED", label: "Rejected" },
  { value: "FAILED", label: "Failed" },
];

export const CASHOUT_STATUS_VALUES = CASHOUT_STATUSES.map((s) => s.value);

export const REFERRAL_STATUSES = [
  { value: "REGISTERED", label: "Registered" },
  { value: "ACTIVE", label: "Active" },
  { value: "EXPIRED", label: "Expired" },
  { value: "BLOCKED", label: "Blocked" },
];

export const REFERRAL_STATUS_VALUES = REFERRAL_STATUSES.map((s) => s.value);

const label = (list: { value: string; label: string }[], status: string) =>
  list.find((s) => s.value === status?.toUpperCase())?.label ?? status;

export const cashoutStatusLabel = (status: string) => label(CASHOUT_STATUSES, status);
export const referralStatusLabel = (status: string) => label(REFERRAL_STATUSES, status);

export function cashoutStatusVariant(status: string): Variant {
  switch (status?.toUpperCase()) {
    case "PENDING_REVIEW":
      return "warning";
    case "APPROVED":
    case "PROCESSING":
      return "info";
    case "PAID":
      return "success";
    case "REJECTED":
    case "FAILED":
      return "error";
    default:
      return "neutral";
  }
}

export function referralStatusVariant(status: string): Variant {
  switch (status?.toUpperCase()) {
    case "ACTIVE":
      return "success";
    case "REGISTERED":
      return "info";
    case "BLOCKED":
      return "error";
    default:
      return "neutral";
  }
}
