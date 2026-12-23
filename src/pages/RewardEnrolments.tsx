import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataPagination } from "@/components/ui/DataPagination";
import {
  getRewardMeta,
  useRewardEnrolmentCounts,
  useRewardEnrolments,
} from "@/hooks/useCampaignQueries";
import { formatDateTime, formatNgn, formatUsd } from "@/components/campaign/format";
import {
  ENROLMENT_STATUSES as STATUSES,
  ENROLMENT_STATUS_VALUES as STATUS_VALUES,
  enrolmentStatusVariant as statusVariant,
} from "@/components/campaign/enrolmentStatus";
import { RewardEnrolment } from "@/types/campaign";
import { cn } from "@/lib/utils";

const PAGE_SIZE_OPTIONS = [20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;
const COLUMN_COUNT = 8;

const nf = new Intl.NumberFormat("en-US");

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export default function RewardEnrolments() {
  const { rewardId } = useParams<{ rewardId: string }>();
  const reward = getRewardMeta(rewardId);
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter and paging state lives in the URL so refresh/back/share keep it.
  const statusParam = searchParams.get("status")?.toUpperCase() ?? "";
  const status = STATUS_VALUES.includes(statusParam) ? statusParam : "all";
  const page = parsePositiveInt(searchParams.get("page"), 1);
  const sizeParam = parsePositiveInt(searchParams.get("size"), DEFAULT_PAGE_SIZE);
  const pageSize = PAGE_SIZE_OPTIONS.includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE;

  const updateParams = (next: { status?: string; page?: number; size?: number }) => {
    const merged = { status, page, size: pageSize, ...next };
    const params = new URLSearchParams();
    if (merged.status !== "all") params.set("status", merged.status.toLowerCase());
    if (merged.page > 1) params.set("page", String(merged.page));
    if (merged.size !== DEFAULT_PAGE_SIZE) params.set("size", String(merged.size));
    setSearchParams(params);
  };

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useRewardEnrolments(
    reward?.id ?? null,
    { status, pageNumber: page, pageSize },
  );
  const counts = useRewardEnrolmentCounts(reward?.id ?? null, STATUS_VALUES);

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // A page number past the end (stale link, list shrank) → go to the last page.
  useEffect(() => {
    if (data && !isPlaceholderData && page > totalPages) {
      updateParams({ page: totalPages });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, isPlaceholderData, page, totalPages]);

  // Back to the top of the table when changing page.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  if (!reward) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/campaign/rewards">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Rewards
          </Link>
        </Button>
        <div className="content-card py-12 text-center text-sm text-muted-foreground">
          This reward doesn't exist.
        </div>
      </div>
    );
  }

  const tabLabel = (value: string, label: string) => {
    const count = counts[value];
    return (
      <span className="flex items-center gap-1.5">
        {label}
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
          {count == null ? "…" : nf.format(count)}
        </span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb + header */}
      <div className="space-y-2">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link to="/campaign/rewards" className="hover:text-foreground">
            Rewards
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground">{reward.name}</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="page-header">
            <h1 className="page-title">{reward.name} — Enrolments</h1>
            <p className="page-description">Users enrolled in this reward and their progress</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Status tabs with counts */}
      <Tabs value={status} onValueChange={(v) => updateParams({ status: v, page: 1 })}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="all">{tabLabel("all", "All")}</TabsTrigger>
          {STATUSES.map((s) => (
            <TabsTrigger key={s.value} value={s.value}>
              {tabLabel(s.value, s.label)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Table */}
      <div className="content-card relative">
        {isFetching && !isLoading && (
          <div className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-primary" aria-hidden="true" />
        )}
        <div className="overflow-x-auto">
          <table className={cn("data-table", isPlaceholderData && "opacity-60 transition-opacity")}>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Amount Left</th>
                <th>Bonus</th>
                <th>Enrolled</th>
                <th>Expires</th>
                <th>Payout</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="py-12">
                    <div className="flex justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                  </td>
                </tr>
              )}
              {!isLoading && isError && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="py-12 text-center text-sm">
                    <p className="text-destructive">Failed to load enrolments. Please try again.</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
                      <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
                    </Button>
                  </td>
                </tr>
              )}
              {!isLoading && !isError && items.length === 0 && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="py-12 text-center text-sm text-muted-foreground">
                    {status === "all" ? "No enrolments yet." : "No enrolments with this status."}
                  </td>
                </tr>
              )}
              {!isLoading && !isError && items.map((row) => <EnrolmentRow key={row.id ?? row.userId} row={row} />)}
            </tbody>
          </table>
        </div>
        {!isLoading && !isError && (
          <DataPagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            onPageChange={(p) => updateParams({ page: p })}
            onPageSizeChange={(size) => updateParams({ size, page: 1 })}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
          />
        )}
      </div>
    </div>
  );
}

function EnrolmentRow({ row }: { row: RewardEnrolment }) {
  const pct = Math.min(100, Math.max(0, Number(row.progressPct) || 0));
  return (
    <tr>
      <td>
        <p className="text-sm font-medium">{row.customerName || "—"}</p>
        <p className="font-mono text-xs text-muted-foreground">{row.phoneNumber || "—"}</p>
      </td>
      <td>
        <StatusBadge status={statusVariant(row.status)}>{row.status}</StatusBadge>
      </td>
      <td className="min-w-[160px]">
        <div className="flex items-center justify-between text-xs">
          <span>
            {formatUsd(row.cumulativeUsd)} / {formatUsd(row.targetUsd)}
          </span>
          <span className="text-muted-foreground">{pct.toFixed(0)}%</span>
        </div>
        <Progress value={pct} className="mt-1 h-1.5" />
      </td>
      <td className="text-sm">{formatUsd(row.amountLeftUsd)}</td>
      <td className="text-sm">{formatNgn(row.bonusNgn)}</td>
      <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(row.enrolledAtUtc)}</td>
      <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(row.expiresAtUtc)}</td>
      <td className="text-sm">
        {row.paidAtUtc || row.payoutUsdt != null ? (
          <div>
            <p>{row.payoutUsdt != null ? `${row.payoutUsdt} USDT` : "—"}</p>
            {row.paidAtUtc && (
              <p className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(row.paidAtUtc)}</p>
            )}
            {row.txHash && (
              <p className="max-w-[160px] truncate font-mono text-xs text-muted-foreground" title={row.txHash}>
                {row.txHash}
              </p>
            )}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  );
}
