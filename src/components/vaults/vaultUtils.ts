import { VaultAsset } from "@/types/vault";

// Balance as a number: the parsed value, or the raw string if the number is
// missing. null when neither is usable.
export function numericBalance(value: number | null | undefined, raw: string | null | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (raw != null && raw.trim() !== "") {
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

// Display a balance. Per the API: if the number is null, show the raw string.
export function formatBalance(value: number | null | undefined, raw: string | null | undefined): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 }).format(value);
  }
  return raw?.trim() ? raw : "—";
}

export function formatDateTime(ts: string | null | undefined): string {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 360 → "6 hours", 90 → "1 hr 30 min", 1440 → "1 day"
export function formatCooldown(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "—";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  if (hours) parts.push(`${hours} hr${hours === 1 ? "" : "s"}`);
  if (mins) parts.push(`${mins} min`);
  if (parts.length === 1 && !days && !mins) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return parts.join(" ");
}

// True when the asset's available balance is below the threshold.
export function isBelowThreshold(asset: VaultAsset | undefined, minAvailable: number): boolean | null {
  if (!asset) return null;
  const available = numericBalance(asset.available, asset.availableRaw);
  if (available == null) return null;
  return available < minAvailable;
}

export function truncateMiddle(value: string, keep = 6): string {
  return value.length <= keep * 2 + 1 ? value : `${value.slice(0, keep)}…${value.slice(-keep)}`;
}
