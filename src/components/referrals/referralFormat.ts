// "a@x.com, b@y.com" → ["a@x.com", "b@y.com"]
export function splitEmails(csv: string | null | undefined): string[] {
  return (csv ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

// 0.5 → "50%"
export function formatRate(rate: number | null | undefined): string {
  if (rate == null) return "—";
  return `${+(rate * 100).toFixed(2)}%`;
}

export function formatDays(days: number | null | undefined, empty = "—"): string {
  if (days == null) return empty;
  return `${days.toLocaleString("en-US")} day${days === 1 ? "" : "s"}`;
}
