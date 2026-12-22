import { useState, useEffect } from "react";
import {
  Search,
  ArrowDownLeft,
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
import { useReceives, useReceiveStats } from "@/hooks/useReceiveQueries";
import { ReceiveDetailsSheet } from "@/components/receives/ReceiveDetailsSheet";

const txTypeColors: Record<string, string> = {
  "On-Chain": "bg-primary/10 text-primary",
  "On-Ramp": "bg-success/10 text-success",
  Internal: "bg-muted text-muted-foreground",
};

function statusVariant(status: string): "success" | "warning" | "error" {
  const s = status.toLowerCase();
  if (["completed", "credited", "confirmed", "complete"].includes(s)) return "success";
  if (["pending", "processing", "initiated", "detected"].includes(s)) return "warning";
  return "error";
}

const PAGE_SIZE_OPTIONS = [15, 25, 50];

export default function OxsReceive() {
  const [selectedReceiveId, setSelectedReceiveId] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Filter state
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [coin, setCoin] = useState("all");
  const [txType, setTxType] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, coin, txType, status, dateFrom, dateTo]);

  const { data: stats } = useReceiveStats();

  const { data, isLoading, isError } = useReceives({
    Search: search,
    Coin: coin,
    TxType: txType,
    Status: status,
    DateFrom: dateFrom || undefined,
    DateTo: dateTo || undefined,
    PageNo: currentPage,
    PageSize: pageSize,
  });

  const receives = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const totalCount = data?.totalCount ?? 0;

  const hasActiveFilters =
    !!searchInput || coin !== "all" || txType !== "all" ||
    status !== "all" || !!dateFrom || !!dateTo;

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setCoin("all");
    setTxType("all");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="page-header">
          <h1 className="page-title">Receive (OpenXSwitch)</h1>
          <p className="page-description">
            Wallet credit events — value entering customer sub-wallets via OpenXSwitch custody
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
          OpenXSwitch · RECEIVE primitive
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="metric-card border-success/30">
          <div className="flex items-center gap-2">
            <ArrowDownLeft className="h-4 w-4 text-success" />
            <p className="metric-label">Total Received</p>
          </div>
          <p className="metric-value mt-1 text-success">
            {stats ? `${Number(stats.totalAmount).toFixed(2)} USDT` : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {stats ? `${stats.totalCount} receives` : ""}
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
          <p className="metric-label">Pending</p>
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
          <FilterField label="Search" htmlFor="receives-search" className="min-w-[220px] max-w-sm flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="receives-search"
                type="search"
                placeholder="Search user, receive ref, provider ref..."
                className="pl-9"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </FilterField>
          <FilterField label="Coin" htmlFor="receives-coin">
            <Select value={coin} onValueChange={setCoin}>
              <SelectTrigger id="receives-coin" className="w-36">
                <SelectValue placeholder="Coin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Coins</SelectItem>
                <SelectItem value="USDT">USDT</SelectItem>
                <SelectItem value="USDC">USDC</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Tx Type" htmlFor="receives-tx-type">
            <Select value={txType} onValueChange={setTxType}>
              <SelectTrigger id="receives-tx-type" className="w-40">
                <SelectValue placeholder="Tx Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tx Types</SelectItem>
                <SelectItem value="On-Chain">On-Chain</SelectItem>
                <SelectItem value="On-Ramp">On-Ramp</SelectItem>
                <SelectItem value="Internal">Internal</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Status" htmlFor="receives-status">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="receives-status" className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="detected">Detected</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="credited">Credited</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Date from" htmlFor="receives-from">
            <Input
              id="receives-from"
              type="date"
              className="w-40"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </FilterField>
          <FilterField label="Date to" htmlFor="receives-to">
            <Input
              id="receives-to"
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
              <th>Coin</th>
              <th>Tx Type</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Provider Ref</th>
              <th className="text-right">View</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={8} className="py-12">
                  <div className="flex justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-destructive">
                  Failed to load receives. Please try again.
                </td>
              </tr>
            )}
            {!isLoading && !isError && receives.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                  No receives found.
                </td>
              </tr>
            )}
            {receives.map((rcv) => (
              <tr
                key={rcv.id}
                className={cn(
                  "cursor-pointer",
                  statusVariant(rcv.status) === "error" && "bg-destructive/5"
                )}
                onClick={() => { setSelectedReceiveId(rcv.id); setSheetOpen(true); }}
              >
                <td className="text-muted-foreground text-sm">
                  {new Date(rcv.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td>
                  <div>
                    <p className="font-medium text-sm">{rcv.userFullName}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {rcv.toSubwalletId ? `${rcv.toSubwalletId.substring(0, 10)}…` : "—"}
                    </p>
                  </div>
                </td>
                <td>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary/10 text-primary">
                    {rcv.coin}
                  </span>
                </td>
                <td>
                  <span
                    className={cn(
                      "inline-flex items-center px-2 py-1 rounded text-xs font-medium",
                      txTypeColors[rcv.txType] ?? "bg-muted text-muted-foreground"
                    )}
                  >
                    {rcv.txType}
                  </span>
                </td>
                <td>
                  <p className="font-semibold text-sm text-success">
                    {Number(rcv.amount).toFixed(4)}
                  </p>
                  <p className="text-xs text-muted-foreground">{rcv.coin}</p>
                </td>
                <td>
                  <StatusBadge status={statusVariant(rcv.status)}>
                    {rcv.statusDisplay ?? rcv.status}
                  </StatusBadge>
                </td>
                <td className="font-mono text-xs text-muted-foreground max-w-[160px] truncate">
                  {rcv.providerRef ?? "—"}
                </td>
                <td className="text-right" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { setSelectedReceiveId(rcv.id); setSheetOpen(true); }}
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

      <ReceiveDetailsSheet
        receiveId={selectedReceiveId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  );
}
