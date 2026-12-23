import type { ElementType } from "react";
import { Users, ShieldCheck, Activity, Snowflake, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserStats } from "@/types/user";

type Tone = "neutral" | "success" | "primary" | "warning" | "destructive";

// Full class strings so Tailwind keeps them.
const TONES: Record<Tone, { icon: string; value: string; bar: string }> = {
  neutral: {
    icon: "bg-muted text-foreground",
    value: "text-foreground",
    bar: "bg-foreground",
  },
  success: {
    icon: "bg-success/15 text-success",
    value: "text-success",
    bar: "bg-success",
  },
  primary: {
    icon: "bg-primary/15 text-primary",
    value: "text-primary",
    bar: "bg-primary",
  },
  warning: {
    icon: "bg-warning/15 text-warning",
    value: "text-warning",
    bar: "bg-warning",
  },
  destructive: {
    icon: "bg-destructive/15 text-destructive",
    value: "text-destructive",
    bar: "bg-destructive",
  },
};

const nf = new Intl.NumberFormat("en-US");

interface StatCardProps {
  label: string;
  value?: number;
  icon: ElementType;
  tone: Tone;
  footer?: string;
  /** 0–100: draws a thin progress bar under the value */
  progress?: number;
}

function StatCard({ label, value, icon: Icon, tone, footer, progress }: StatCardProps) {
  const t = TONES[tone];
  return (
    // Background tint comes from the shared .metric-card style (index.css)
    <div className="metric-card overflow-hidden" data-tone={tone === "neutral" ? undefined : tone}>
      <div className="flex items-start justify-between gap-3">
        <p className="metric-label">{label}</p>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", t.icon)}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className={cn("mt-2 text-3xl font-semibold tracking-tight tabular-nums", t.value)}>
        {typeof value === "number" ? nf.format(value) : "—"}
      </p>
      {typeof progress === "number" && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", t.bar)}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
      <p className="mt-2 min-h-4 text-xs text-muted-foreground">{footer}</p>
    </div>
  );
}

interface UserStatsCardsProps {
  stats?: UserStats;
  periodLabel?: string; // set when a period other than "All Time" is picked
  loading?: boolean;
}

export function UserStatsCards({ stats, periodLabel, loading }: UserStatsCardsProps) {
  const share = (n?: number) =>
    stats?.totalUsers && typeof n === "number"
      ? `${Math.round((n / stats.totalUsers) * 100)}% of users`
      : "";

  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2 lg:grid-cols-5 transition-opacity",
        loading && "opacity-60",
      )}
    >
      <StatCard
        label="Total Users"
        value={stats?.totalUsers}
        icon={Users}
        tone="neutral"
        footer={
          periodLabel && typeof stats?.newUsersInPeriod === "number"
            ? `+${nf.format(stats.newUsersInPeriod)} new · ${periodLabel}`
            : "All registered users"
        }
      />
      <StatCard
        label="KYC Verified"
        value={stats?.verifiedUsers}
        icon={ShieldCheck}
        tone="success"
        progress={stats?.verifiedRate}
        footer={typeof stats?.verifiedRate === "number" ? `${stats.verifiedRate}% verified` : ""}
      />
      <StatCard
        label="Active Users"
        value={stats?.activeUsers}
        icon={Activity}
        tone="primary"
        footer={share(stats?.activeUsers)}
      />
      <StatCard
        label="Frozen Wallets"
        value={stats?.frozenWalletUsers}
        icon={Snowflake}
        tone="warning"
        footer={share(stats?.frozenWalletUsers)}
      />
      <StatCard
        label="Flagged"
        value={stats?.flaggedUsers}
        icon={Flag}
        tone="destructive"
        footer={share(stats?.flaggedUsers)}
      />
    </div>
  );
}
