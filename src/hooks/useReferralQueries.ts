import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  approveReferralCashout,
  getReferralCashout,
  getReferralCashouts,
  getReferralConfig,
  getReferrals,
  getReferralSummary,
  rejectReferralCashout,
  updateReferralConfig,
} from "@/services/referral.service";
import {
  CashoutFilter,
  Referral,
  ReferralCashout,
  ReferralConfig,
  ReferralFilter,
  ReferralPage,
  ReferralSummary,
  UpdateReferralConfigPayload,
} from "@/types/referral";

// Standard backend envelope: { success, message, data }
interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

// Paged data as the referral endpoints return it
interface PagedData<T> {
  items?: T[];
  pageNo?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
}

function getErrorMessage(err: unknown): string {
  const backendMessage = (err as { response?: { data?: { message?: unknown } } })?.response?.data
    ?.message;
  if (typeof backendMessage === "string" && backendMessage.trim()) {
    return backendMessage;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Something went wrong. Please try again.";
}

function toPage<T>(data: unknown, pageSize: number): ReferralPage<T> {
  const page = (data as ApiEnvelope<PagedData<T>>)?.data;
  return {
    items: page?.items ?? [],
    totalCount: page?.total ?? 0,
    pageNumber: page?.pageNo ?? 1,
    pageSize: page?.pageSize ?? pageSize,
    totalPages: Math.max(1, page?.totalPages ?? 1),
  };
}

function buildCashoutParams(filters: CashoutFilter): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: filters.page ?? 1,
    pageSize: filters.pageSize ?? 20,
  };
  if (filters.status && filters.status !== "all") params.status = filters.status;
  if (filters.search?.trim()) params.search = filters.search.trim();
  return params;
}

function buildReferralParams(filters: ReferralFilter): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page: filters.page ?? 1,
    pageSize: filters.pageSize ?? 20,
  };
  if (filters.status && filters.status !== "all") params.status = filters.status;
  if (filters.referrerUserId) params.referrerUserId = filters.referrerUserId;
  return params;
}

const keys = {
  summary: ["referral-summary"] as const,
  cashouts: ["referral-cashouts"] as const,
  cashout: (id: number) => ["referral-cashout", id] as const,
  referrals: ["referrals"] as const,
  config: ["referral-config"] as const,
};

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useReferralSummary() {
  return useQuery({
    queryKey: keys.summary,
    queryFn: getReferralSummary,
    select: (data: unknown) => (data as ApiEnvelope<ReferralSummary>)?.data,
  });
}

export function useReferralCashouts(filters: CashoutFilter) {
  const params = buildCashoutParams(filters);
  return useQuery({
    queryKey: [...keys.cashouts, params] as const,
    queryFn: () => getReferralCashouts(params),
    placeholderData: (prev) => prev,
    select: (data: unknown) => toPage<ReferralCashout>(data, Number(params.pageSize)),
  });
}

// Number of cash-outs with one status (e.g. the review queue). Asks for a
// single row and reads the total, so it stays cheap however long the list.
export function useReferralCashoutCount(status: string) {
  const params = buildCashoutParams({ status, page: 1, pageSize: 1 });
  return useQuery({
    queryKey: [...keys.cashouts, "count", status] as const,
    queryFn: () => getReferralCashouts(params),
    staleTime: 60_000,
    select: (data: unknown) => (data as ApiEnvelope<PagedData<ReferralCashout>>)?.data?.total ?? 0,
  });
}

export function useReferralCashout(id: number | null, enabled = true) {
  return useQuery({
    queryKey: keys.cashout(id as number),
    queryFn: () => getReferralCashout(id as number),
    enabled: enabled && id != null,
    select: (data: unknown) => (data as ApiEnvelope<ReferralCashout>)?.data,
  });
}

export function useReferrals(filters: ReferralFilter) {
  const params = buildReferralParams(filters);
  return useQuery({
    queryKey: [...keys.referrals, params] as const,
    queryFn: () => getReferrals(params),
    placeholderData: (prev) => prev,
    select: (data: unknown) => toPage<Referral>(data, Number(params.pageSize)),
  });
}

export function useReferralConfig() {
  return useQuery({
    queryKey: keys.config,
    queryFn: getReferralConfig,
    select: (data: unknown) => (data as ApiEnvelope<ReferralConfig>)?.data,
  });
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

// A review changes the cash-out, the queue, its counts and the summary totals.
function useInvalidateAfterReview() {
  const queryClient = useQueryClient();
  return (id: number) => {
    queryClient.invalidateQueries({ queryKey: keys.cashout(id) });
    queryClient.invalidateQueries({ queryKey: keys.cashouts });
    queryClient.invalidateQueries({ queryKey: keys.summary });
  };
}

export function useApproveCashout(onSuccess?: () => void) {
  const invalidate = useInvalidateAfterReview();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) => approveReferralCashout(id, reason),
    onSuccess: (_data, { id }) => {
      invalidate(id);
      toast.success("Cash-out approved. The bank payout has started.");
      onSuccess?.();
    },
    onError: (err, { id }) => {
      // Usually "already reviewed": show the latest state.
      invalidate(id);
      toast.error(getErrorMessage(err));
    },
  });
}

export function useRejectCashout(onSuccess?: () => void) {
  const invalidate = useInvalidateAfterReview();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => rejectReferralCashout(id, reason),
    onSuccess: (_data, { id }) => {
      invalidate(id);
      toast.success("Cash-out rejected. The amount is back in the customer's available balance.");
      onSuccess?.();
    },
    onError: (err, { id }) => {
      invalidate(id);
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateReferralConfig(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateReferralConfigPayload) => updateReferralConfig(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: keys.config });
      toast.success((data as ApiEnvelope<unknown>)?.message || "Referral settings updated");
      onSuccess?.();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
