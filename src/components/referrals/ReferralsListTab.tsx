import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataPagination } from "@/components/ui/DataPagination";
import { cn } from "@/lib/utils";
import { useReferrals } from "@/hooks/useReferralQueries";
import { formatDateTime, formatUsd } from "@/components/campaign/format";
import { Referral } from "@/types/referral";
import {
  REFERRAL_STATUSES,
  REFERRAL_STATUS_VALUES,
  referralStatusLabel,
  referralStatusVariant,
} from "./referralStatus";

const PAGE_SIZE_OPTIONS = [20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;
const COLUMN_COUNT = 7;

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function ReferralsListTab() {
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = searchParams.get("status")?.toUpperCase() ?? "";
  const status = REFERRAL_STATUS_VALUES.includes(statusParam) ? statusParam : "all";
  // Filter by one referrer: set by clicking a referrer's name in the table.
  const referrerUserId = searchParams.get("referrer") ?? "";
  const referrerName = searchParams.get("referrerName") ?? "";
  const page = parsePositiveInt(searchParams.get("page"), 1);
  const sizeParam = parsePositiveInt(searchParams.get("size"), DEFAULT_PAGE_SIZE);
  const pageSize = PAGE_SIZE_OPTIONS.includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE;

  const updateParams = (next: {
    status?: string;
    referrer?: { id: string; name: string } | null;
    page?: number;
    size?: number;
  }) => {
    const referrer =
      next.referrer === undefined ? (referrerUserId ? { id: referrerUserId, name: referrerName } : null) : next.referrer;
    const merged = { status, page, size: pageSize, ...next };
    const params = new URLSearchParams({ tab: "referrals" });
    if (merged.status !== "all") params.set("status", merged.status.toLowerCase());
    if (referrer) {
      params.set("referrer", referrer.id);
      if (referrer.name) params.set("referrerName", referrer.name);
    }
    if (merged.page > 1) params.set("page", String(merged.page));
    if (merged.size !== DEFAULT_PAGE_SIZE) params.set("size", String(merged.size));
    setSearchParams(params, { replace: true });
  };

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useReferrals({
    status,
    referrerUserId,
    page,
    pageSize,
  });

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;

  useEffect(() => {
    if (data && !isPlaceholderData && page > totalPages) updateParams({ page: totalPages });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, isPlaceholderData, page, totalPages]);

  const hasActiveFilters = status !== "all" || !!referrerUserId;

  return (
    <>
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <Select value={status} onValueChange={(v) => updateParams({ status: v, page: 1 })}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {REFERRAL_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {referrerUserId && (
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 py-1 pl-3 pr-1 text-sm">
            <span className="text-muted-foreground">Referrer:</span> {referrerName || referrerUserId}
            <button
              type="button"
              onClick={() => updateParams({ referrer: null, page: 1 })}
              className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Clear referrer filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => updateParams({ status: "all", referrer: null, page: 1 })}
            className="text-muted-foreground"
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Clear
          </Button>
        )}
        {!referrerUserId && (
          <p className="text-xs text-muted-foreground">Click a referrer to see only their referrals.</p>
        )}
      </div>

      {/* Table */}
      <div className="content-card relative">
        {isFetching && !isLoading && (
          <div className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-primary" aria-hidden="true" />
        )}
        <div className="overflow-x-auto">
          <table className={cn("data-table", isPlaceholderData && "opacity-60 transition-opacity")}>
            <thead>
              <tr>
                <th>Registered</th>
                <th>Referrer</th>
                <th>Referee</th>
                <th>Code</th>
                <th>Status</th>
                <th>Earns Until</th>
                <th className="text-right">Earned</th>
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
                  <td colSpan={COLUMN_COUNT} className="py-12 text-center text-sm text-destructive">
                    Failed to load referrals.{" "}
                    <button type="button" className="underline" onClick={() => refetch()}>
                      Try again
                    </button>
                  </td>
                </tr>
              )}
              {!isLoading && !isError && items.length === 0 && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="py-12 text-center text-sm text-muted-foreground">
                    {hasActiveFilters ? "No referrals match these filters." : "No referrals found."}
                  </td>
                </tr>
              )}
              {!isLoading &&
                !isError &&
                items.map((row) => (
                  <ReferralRow
                    key={row.id}
                    row={row}
                    filtered={!!referrerUserId}
                    onFilterReferrer={() =>
                      updateParams({ referrer: { id: row.referrerUserId, name: row.referrerName ?? "" }, page: 1 })
                    }
                  />
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {!isLoading && !isError && totalCount > 0 && (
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
    </>
  );
}

function ReferralRow({
  row,
  filtered,
  onFilterReferrer,
}: {
  row: Referral;
  filtered: boolean;
  onFilterReferrer: () => void;
}) {
  const variant = referralStatusVariant(row.status);
  return (
    <tr className={cn(variant === "error" && "bg-destructive/5")}>
      <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(row.registeredAtUtc)}</td>
      <td>
        {filtered ? (
          <p className="font-medium text-sm">{row.referrerName || "—"}</p>
        ) : (
          <button
            type="button"
            onClick={onFilterReferrer}
            className="text-left font-medium text-sm hover:text-primary hover:underline"
            title="Show only this referrer's referrals"
          >
            {row.referrerName || row.referrerUserId}
          </button>
        )}
      </td>
      <td>
        <p className="text-sm">{row.refereeName || "—"}</p>
        {row.note && <p className="max-w-[260px] text-xs text-muted-foreground">{row.note}</p>}
      </td>
      <td className="font-mono text-xs">{row.code}</td>
      <td>
        <StatusBadge status={variant}>{referralStatusLabel(row.status)}</StatusBadge>
      </td>
      <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(row.earningEndsAtUtc)}</td>
      <td className="text-right font-semibold text-sm">{formatUsd(row.earnedUsd)}</td>
    </tr>
  );
}
