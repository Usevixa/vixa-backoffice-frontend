import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Eye, Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useReferralCashouts } from "@/hooks/useReferralQueries";
import { formatDateTime, formatUsd } from "@/components/campaign/format";
import { ReferralCashout } from "@/types/referral";
import {
  CASHOUT_STATUSES,
  CASHOUT_STATUS_VALUES,
  cashoutStatusLabel,
  cashoutStatusVariant,
} from "./referralStatus";
import { CashoutDetailsSheet } from "./CashoutDetailsSheet";
import { ReviewAction, ReviewCashoutDialog } from "./ReviewCashoutDialog";

const PAGE_SIZE_OPTIONS = [20, 50, 100];
const DEFAULT_PAGE_SIZE = 20;
// The list opens on the review queue.
const DEFAULT_STATUS = "PENDING_REVIEW";
const COLUMN_COUNT = 7;

function parsePositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function CashoutsTab() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter and paging state lives in the URL so refresh/back/share keep it.
  const statusParam = searchParams.get("status")?.toUpperCase() ?? "";
  const status =
    statusParam === "ALL" ? "all" : CASHOUT_STATUS_VALUES.includes(statusParam) ? statusParam : DEFAULT_STATUS;
  const search = searchParams.get("q") ?? "";
  const page = parsePositiveInt(searchParams.get("page"), 1);
  const sizeParam = parsePositiveInt(searchParams.get("size"), DEFAULT_PAGE_SIZE);
  const pageSize = PAGE_SIZE_OPTIONS.includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE;

  const updateParams = (next: { status?: string; q?: string; page?: number; size?: number }) => {
    const merged = { status, q: search, page, size: pageSize, ...next };
    const params = new URLSearchParams();
    if (merged.status !== DEFAULT_STATUS) params.set("status", merged.status.toLowerCase());
    if (merged.q) params.set("q", merged.q);
    if (merged.page > 1) params.set("page", String(merged.page));
    if (merged.size !== DEFAULT_PAGE_SIZE) params.set("size", String(merged.size));
    setSearchParams(params, { replace: true });
  };

  // Search as you type, like the other list pages.
  const [searchInput, setSearchInput] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput.trim() !== search) updateParams({ q: searchInput.trim(), page: 1 });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useReferralCashouts({
    status,
    search,
    page,
    pageSize,
  });

  const [viewing, setViewing] = useState<ReferralCashout | null>(null);
  const [review, setReview] = useState<{ cashout: ReferralCashout; action: ReviewAction } | null>(null);

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // A page number past the end (stale link, queue shrank) → go to the last page.
  useEffect(() => {
    if (data && !isPlaceholderData && page > totalPages) updateParams({ page: totalPages });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, isPlaceholderData, page, totalPages]);

  const hasActiveFilters = !!searchInput || status !== DEFAULT_STATUS;
  const clearFilters = () => {
    setSearchInput("");
    updateParams({ status: DEFAULT_STATUS, q: "", page: 1 });
  };

  return (
    <>
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search reference, customer, phone, account name..."
            className="pl-9"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Select value={status} onValueChange={(v) => updateParams({ status: v, page: 1 })}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {CASHOUT_STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
            <X className="mr-1 h-3.5 w-3.5" />
            Clear
          </Button>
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
                <th>Requested</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Bank</th>
                <th>Status</th>
                <th>Reference</th>
                <th className="text-right">View</th>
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
                    Failed to load cash-outs.{" "}
                    <button type="button" className="underline" onClick={() => refetch()}>
                      Try again
                    </button>
                  </td>
                </tr>
              )}
              {!isLoading && !isError && items.length === 0 && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="py-12 text-center text-sm text-muted-foreground">
                    {search
                      ? "No cash-outs match your search."
                      : status === DEFAULT_STATUS
                        ? "No cash-outs waiting for review."
                        : "No cash-outs found."}
                  </td>
                </tr>
              )}
              {!isLoading &&
                !isError &&
                items.map((row) => <CashoutRow key={row.id} row={row} onSelect={() => setViewing(row)} />)}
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

      <CashoutDetailsSheet
        cashout={viewing}
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
        onReview={(cashout, action) => setReview({ cashout, action })}
      />
      <ReviewCashoutDialog
        cashout={review?.cashout ?? null}
        action={review?.action ?? null}
        onOpenChange={(open) => !open && setReview(null)}
      />
    </>
  );
}

function CashoutRow({ row, onSelect }: { row: ReferralCashout; onSelect: () => void }) {
  const variant = cashoutStatusVariant(row.status);
  return (
    <tr
      className={cn(
        "cursor-pointer",
        row.status?.toUpperCase() === "PENDING_REVIEW" && "bg-warning/5",
        variant === "error" && "bg-destructive/5",
      )}
      onClick={onSelect}
    >
      <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(row.createdAtUtc)}</td>
      <td>
        <div>
          <p className="font-medium text-sm">{row.referrerName || "—"}</p>
          <p className="text-xs text-muted-foreground font-mono">{row.referrerPhone || "—"}</p>
        </div>
      </td>
      <td>
        <p className="font-semibold text-sm">{formatUsd(row.amountUsd)}</p>
      </td>
      <td>
        {row.bankName ? (
          <div>
            <p className="text-sm">{row.bankName}</p>
            <p className="text-xs text-muted-foreground">
              {row.accountName || "—"}
              {row.accountNumber && <span className="font-mono"> · ••••{row.accountNumber.slice(-4)}</span>}
            </p>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td>
        <StatusBadge status={variant}>{cashoutStatusLabel(row.status)}</StatusBadge>
      </td>
      <td className="font-mono text-xs text-muted-foreground max-w-[160px] truncate" title={row.reference}>
        {row.reference}
      </td>
      <td className="text-right" onClick={(e) => e.stopPropagation()}>
        <Button size="sm" variant="ghost" onClick={onSelect} aria-label="View cash-out">
          <Eye className="h-4 w-4" />
        </Button>
      </td>
    </tr>
  );
}
