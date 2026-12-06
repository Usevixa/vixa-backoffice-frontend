// Enrolment statuses. ACTIVE is confirmed by the API; the rest follow the
// enrolment lifecycle (matured → paid, or expired) — adjust if the backend
// uses different values.
export const ENROLMENT_STATUSES = [
  { value: "ACTIVE", label: "Active" },
  { value: "MATURED", label: "Matured" },
  { value: "PAID", label: "Paid" },
  { value: "EXPIRED", label: "Expired" },
];

export const ENROLMENT_STATUS_VALUES = ENROLMENT_STATUSES.map((s) => s.value);

export function enrolmentStatusVariant(
  status: string,
): "success" | "warning" | "error" | "info" | "neutral" {
  switch (status?.toUpperCase()) {
    case "ACTIVE":
      return "info";
    case "MATURED":
      return "warning";
    case "PAID":
    case "COMPLETED":
      return "success";
    case "FAILED":
      return "error";
    default:
      return "neutral";
  }
}
