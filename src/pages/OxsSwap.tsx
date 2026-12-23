import { useState, useEffect } from "react";
import {
  Search,
  RefreshCw,
  ArrowRight,
  Eye,
  Loader2,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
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
import { FilterField } from "@/components/ui/FilterField";
import { cn } from "@/lib/utils";
import { useSwaps, useSwapStats } from "@/hooks/useSwapQueries";
import { SwapDetailsSheet } from "@/components/swaps/SwapDetailsSheet";

function statusVariant(status: string): "success" | "warning" | "error" {
  const s = status.toLowerCase();
  if (["completed", "swap_completed"].includes(s)) return "success";
  if (["pending", "processing", "initiated", "rate_locked"].includes(s)) return "warning";
  return "error";
}

const PAGE_SIZE_OPTIONS = [15, 25, 50];

export default function OxsSwap() {
  const [selectedSwapId, setSelectedSwapId] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Filter state
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [fromCoin, setFromCoin] = useState("all");
  const [toCoin, setToCoin] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Debounce search — waits 400ms after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Reset to page 1 when any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, fromCoin, toCoin, status, dateFrom, dateTo]);

  const { data, isLoading, isError } = useSwaps({
    Search: search,
    FromCoin: fromCoin,
    ToCoin: toCoin,
    Status: status,
    DateFrom: dateFrom || undefined,
    DateTo: dateTo || undefined,
    PageNo: currentPage,
    PageSize: pageSize,
  });

  const { data: stats } = useSwapStats();

  const swaps = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const totalCount = data?.totalCount ?? 0;

  const hasActiveFilters =
    !!searchInput || fromCoin !== "all" || toCoin !== "all" ||
    status !== "all" || !!dateFrom || !!dateTo;

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFromCoin("all");
    setToCoin("all");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="page-header">
          <h1 className="page-title">Swap (OpenXSwitch)</h1>
          <p className="page-description">
            Coin-to-coin swaps inside OpenXSwitch custody — USDT → SOL, SOL → USDC, ETH → USDT, and 200+ pairs
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
          OpenXSwitch · SWAP · 200+ coin pairs supported
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="metric-card border-primary/30">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-primary" />
            <p className="metric-label">Total Swap Volume</p>
          </div>
          <p className="metric-value mt-1 text-primary">
            {stats ? `${Number(stats.totalAmount).toFixed(2)} USDT` : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {stats ? `${stats.totalCount} swaps` : ""}
          </p>
        </div>
        <div className="metric-card">
          <p className="metric-label">Completed</p>
          <p className="metric-value mt-1 text-success">{stats?.completedCount ?? "—"}</p>
          {stats && stats.completedTodayCount > 0 && (
            <p className="text-xs text-muted-foreground mt-1">{stats.completedTodayCount} today</p>
          )}
        </div>
        <div className="metric-card border-warning/30">
          <p className="metric-label">Processing</p>
          <p className="metric-value mt-1 text-warning">{stats?.pendingCount ?? "—"}</p>
        </div>
        <div className="metric-card border-destructive/30">
          <p className="metric-label">Failed (24h)</p>
          <p className="metric-value mt-1 text-destructive">{stats?.failed24hCount ?? "—"}</p>
          {stats && stats.successRate > 0 && (
            <p className="text-xs text-muted-foreground mt-1">{stats.successRate}% success rate</p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <FilterField label="Search" htmlFor="swaps-search" className="min-w-[220px] max-w-sm flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="swaps-search"
                type="search"
                placeholder="Search swap ref, sub-wallet, user..."
                className="pl-9"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </FilterField>
          <FilterField label="From Coin" htmlFor="swaps-from-coin">
            <Select value={fromCoin} onValueChange={setFromCoin}>
              <SelectTrigger id="swaps-from-coin" className="w-36">
                <SelectValue placeholder="From Coin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All coins</SelectItem>
                <SelectItem value="USDT">USDT</SelectItem>
                <SelectItem value="USDC">USDC</SelectItem>
                <SelectItem value="SOL">SOL</SelectItem>
                <SelectItem value="ETH">ETH</SelectItem>
                <SelectItem value="BTC">BTC</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="To Coin" htmlFor="swaps-to-coin">
            <Select value={toCoin} onValueChange={setToCoin}>
              <SelectTrigger id="swaps-to-coin" className="w-36">
                <SelectValue placeholder="To Coin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All coins</SelectItem>
                <SelectItem value="USDT">USDT</SelectItem>
                <SelectItem value="USDC">USDC</SelectItem>
                <SelectItem value="SOL">SOL</SelectItem>
                <SelectItem value="ETH">ETH</SelectItem>
                <SelectItem value="BTC">BTC</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Status" htmlFor="swaps-status">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="swaps-status" className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Date from" htmlFor="swaps-from">
            <Input
              id="swaps-from"
              type="date"
              className="w-40"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </FilterField>
          <FilterField label="Date to" htmlFor="swaps-to">
            <Input
              id="swaps-to"
              type="date"
              className="w-40"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </FilterField>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-10 text-muted-foreground">
              <X className="mr-1 h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="content-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>User / Sub-wallet</th>
              <th>Conversion</th>
              <th>Amount In</th>
              <th>Amount Out</th>
              <th>Swap Price</th>
              <th>Status</th>
              <th>Swap Ref</th>
              <th className="text-right">View</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={9} className="py-12">
                  <div className="flex justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={9} className="py-12 text-center text-sm text-destructive">
                  Failed to load swaps. Please try again.
                </td>
              </tr>
            )}
            {!isLoading && !isError && swaps.length === 0 && (
              <tr>
                <td colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                  No swaps found.
                </td>
              </tr>
            )}
            {swaps.map((swap) => (
              <tr
                key={swap.id}
                className={cn(
                  "cursor-pointer",
                  statusVariant(swap.statusDisplay) === "error" && "bg-destructive/5"
                )}
                onClick={() => { setSelectedSwapId(swap.id); setSheetOpen(true); }}
              >
                <td className="text-muted-foreground text-sm">
                  {new Date(swap.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td>
                  <div>
                    <p className="font-medium text-sm">{swap.userFullName}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {swap.subwalletId.substring(0, 10)}…
                    </p>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-destructive/10 text-destructive">
                      {swap.fromCoin}
                    </span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-success/10 text-success">
                      {swap.toCoin}
                    </span>
                  </div>
                </td>
                <td>
                  <p className="font-medium text-sm">{Number(swap.amountIn).toFixed(4)}</p>
                  <p className="text-xs text-muted-foreground">{swap.fromCoin}</p>
                </td>
                <td>
                  <p className="font-medium text-sm text-success">{Number(swap.amountOut).toFixed(4)}</p>
                  <p className="text-xs text-muted-foreground">{swap.toCoin}</p>
                </td>
                <td className="font-mono text-xs text-muted-foreground">
                  {swap.swapPrice}
                </td>
                <td>
                  <StatusBadge status={statusVariant(swap.statusDisplay)}>
                    {swap.statusDisplay ?? swap.status}
                  </StatusBadge>
                </td>
                <td className="font-mono text-xs text-muted-foreground max-w-[160px] truncate">
                  {swap.swapRef}
                </td>
                <td className="text-right" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { setSelectedSwapId(swap.id); setSheetOpen(true); }}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <DataPagination
          page={currentPage}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
        />
      </div>

      <SwapDetailsSheet
        swapId={selectedSwapId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  );
}
