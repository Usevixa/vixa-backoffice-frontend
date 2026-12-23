import { useState, useEffect } from "react";
import {
  Search,
  MoreHorizontal,
  Eye,
  UserX,
  Flag,
  Loader2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { User } from "@/types/user";
import { useUsers, useUserStats, useFreezeWallets, useUnfreezeWallet, useFlagUser } from "@/hooks/useUserQueries";
import { UserDetailsSheet } from "@/components/users/UserDetailsSheet";
import { UserStatsCards } from "@/components/users/UserStatsCards";

const riskLevelColors = {
  low: "bg-success/10 text-success",
  medium: "bg-warning/10 text-warning",
  high: "bg-destructive/10 text-destructive",
};

const nf = new Intl.NumberFormat("en-US");

// Same periods the dashboard uses
const PERIOD_LABELS: Record<string, string> = {
  today: "Today",
  "24h": "24h",
  "7d": "7 Days",
  "30d": "30 Days",
  "90d": "90 Days",
  all: "All Time",
};

const PAGE_SIZE_OPTIONS = [25, 50, 100];

export default function Users() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Filter state
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [kycStatus, setKycStatus] = useState("all");
  const [riskLevel, setRiskLevel] = useState("all");
  const [walletStatus, setWalletStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Debounce search input — waits 400ms after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Reset to page 1 when any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, kycStatus, riskLevel, walletStatus, dateFrom, dateTo]);

  const { data: users = [], isLoading, isError } = useUsers({
    Search: search,
    KycStatus: kycStatus,
    RiskLevel: riskLevel,
    WalletStatus: walletStatus,
    DateFrom: dateFrom || undefined,
    DateTo: dateTo || undefined,
  });

  const [statsPeriod, setStatsPeriod] = useState("all");
  const { data: stats, isFetching: statsFetching } = useUserStats(statsPeriod);

  const hasActiveFilters =
    !!searchInput || kycStatus !== "all" || riskLevel !== "all" ||
    walletStatus !== "all" || !!dateFrom || !!dateTo;

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setKycStatus("all");
    setRiskLevel("all");
    setWalletStatus("all");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  };

  // Quick-action mutations for the table row dropdown
  const freezeWalletsMutation = useFreezeWallets();
  const unfreezeWalletMutation = useUnfreezeWallet();
  const flagUserMutation = useFlagUser();

  const selectedUser = users.find((u) => u.userId === selectedUserId) ?? null;

  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const paginatedUsers = users.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleViewUser = (user: User) => {
    setSelectedUserId(user.userId);
    setSheetOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="page-header">
          <h1 className="page-title">Users</h1>
          <p className="page-description">
            Manage platform users, KYC status, risk levels, and wallet access
          </p>
        </div>
        <Select value={statsPeriod} onValueChange={setStatsPeriod}>
          <SelectTrigger className="h-9 w-[140px] text-sm" aria-label="Stats period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PERIOD_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <UserStatsCards
        stats={stats}
        periodLabel={statsPeriod !== "all" ? PERIOD_LABELS[statsPeriod] : undefined}
        loading={statsFetching}
      />

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <FilterField label="Search" htmlFor="users-search" className="min-w-[220px] max-w-sm flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="users-search"
                type="search"
                placeholder="Search by name, phone, user ID..."
                className="pl-9"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </FilterField>
          <FilterField label="KYC Status" htmlFor="users-kyc-status">
            <Select value={kycStatus} onValueChange={setKycStatus}>
              <SelectTrigger id="users-kyc-status" className="w-40">
                <SelectValue placeholder="KYC Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Risk Level" htmlFor="users-risk-level">
            <Select value={riskLevel} onValueChange={setRiskLevel}>
              <SelectTrigger id="users-risk-level" className="w-40">
                <SelectValue placeholder="Risk Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Wallet Status" htmlFor="users-wallet-status">
            <Select value={walletStatus} onValueChange={setWalletStatus}>
              <SelectTrigger id="users-wallet-status" className="w-40">
                <SelectValue placeholder="Wallet Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Wallets</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="frozen">Frozen</SelectItem>
              </SelectContent>
            </Select>
          </FilterField>
          <FilterField label="Date from" htmlFor="users-from">
            <Input
              id="users-from"
              type="date"
              className="w-40"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </FilterField>
          <FilterField label="Date to" htmlFor="users-to">
            <Input
              id="users-to"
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
              <th>User</th>
              <th>Phone</th>
              <th>KYC Status</th>
              <th>Risk Level</th>
              <th>Wallet</th>
              <th>USDT Balance</th>
              <th>Joined</th>
              <th className="text-right">Actions</th>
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
                  Failed to load users. Please try again.
                </td>
              </tr>
            )}
            {!isLoading && !isError && users.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                  No users found.
                </td>
              </tr>
            )}
            {paginatedUsers.map((user) => (
              <tr
                key={user.userId}
                className="cursor-pointer"
                onClick={() => handleViewUser(user)}
              >
                <td>
                  <p className="font-medium text-foreground">{user.fullName}</p>
                </td>
                <td className="text-muted-foreground">{user.phone}</td>
                <td>
                  <StatusBadge
                    status={
                      user.kycStatus.toLowerCase() === "verified"
                        ? "success"
                        : user.kycStatus.toLowerCase() === "pending"
                        ? "warning"
                        : "error"
                    }
                  >
                    {user.kycStatus}
                  </StatusBadge>
                </td>
                <td>
                  <span
                    className={cn(
                      "inline-flex items-center px-2 py-1 rounded text-xs font-medium capitalize",
                      riskLevelColors[user.riskLevel as keyof typeof riskLevelColors] ??
                        "bg-muted text-muted-foreground"
                    )}
                  >
                    {user.riskLevel}
                  </span>
                </td>
                <td>
                  <StatusBadge status={user.walletStatus === "active" ? "success" : "error"}>
                    {user.walletStatus}
                  </StatusBadge>
                </td>
                <td className="font-semibold text-success">
                  {user.usdtBalance.toFixed(2)} USDT
                </td>
                <td className="text-muted-foreground">
                  {new Date(user.joinedAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </td>
                <td className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewUser(user)}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          if (user.walletStatus === "frozen") {
                            unfreezeWalletMutation.mutate(user.userId);
                          } else {
                            freezeWalletsMutation.mutate(user.userId);
                          }
                        }}
                      >
                        <UserX className="mr-2 h-4 w-4" />
                        {user.walletStatus === "frozen" ? "Unfreeze" : "Freeze"} Wallets
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          flagUserMutation.mutate({
                            userId: user.userId,
                            payload: { isFlagged: !user.isFlagged, reason: "" },
                          });
                        }}
                      >
                        <Flag className="mr-2 h-4 w-4" />
                        {user.isFlagged ? "Remove Flag" : "Flag User"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <DataPagination
          page={currentPage}
          pageSize={pageSize}
          totalCount={users.length}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
        />
      </div>

      <UserDetailsSheet
        user={selectedUser}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  );
}
