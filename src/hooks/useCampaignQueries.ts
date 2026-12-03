import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getWelcomeBonus,
  getWelcomeBonusEnrolments,
  updateWelcomeBonus,
} from "@/services/campaign.service";
import {
  Reward,
  RewardEnrolment,
  RewardEnrolmentListResult,
  RewardEnrolmentsFilter,
  RewardId,
  UpdateWelcomeBonusPayload,
  WelcomeBonusSettings,
} from "@/types/campaign";

// Standard backend envelope: { success, message, data }
interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

interface PagedData<T> {
  items?: T[];
  totalCount?: number;
  pageNumber?: number;
  pageSize?: number;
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

// ---------------------------------------------------------------------------
// Reward registry
//
// The backend exposes each reward through its own endpoints rather than a
// single list. Every reward is registered here once; the Rewards page,
// enrolments sheet and edit dialog are all driven from this list, so adding
// a reward means adding an entry (plus its service functions), not
// changing the UI.
// ---------------------------------------------------------------------------

interface RewardDefinition {
  id: RewardId;
  name: string;
  description: string;
  getSettings: () => Promise<unknown>;
  updateSettings: (payload: UpdateWelcomeBonusPayload) => Promise<unknown>;
  getEnrolments: (params: Record<string, string | number>) => Promise<unknown>;
}

const REWARD_DEFINITIONS: RewardDefinition[] = [
  {
    id: "welcome-bonus",
    name: "Welcome Bonus",
    description: "Paid to new users who reach the target transaction volume within the window.",
    getSettings: getWelcomeBonus,
    updateSettings: updateWelcomeBonus,
    getEnrolments: getWelcomeBonusEnrolments,
  },
];

function getDefinition(id: RewardId): RewardDefinition {
  const def = REWARD_DEFINITIONS.find((d) => d.id === id);
  if (!def) throw new Error(`Unknown reward: ${id}`);
  return def;
}

// Name/description for a reward id taken from the URL; null if unknown.
export function getRewardMeta(id: string | undefined): { id: RewardId; name: string; description: string } | null {
  const def = REWARD_DEFINITIONS.find((d) => d.id === id);
  return def ? { id: def.id, name: def.name, description: def.description } : null;
}

function buildEnrolmentParams(filters: RewardEnrolmentsFilter): Record<string, string | number> {
  const params: Record<string, string | number> = {
    PageNumber: filters.pageNumber ?? 1,
    PageSize: filters.pageSize ?? 20,
  };
  if (filters.status && filters.status !== "all") params.Status = filters.status;
  return params;
}

const rewardKey = (id: RewardId) => ["campaign-reward", id] as const;
const enrolmentsKey = (id: RewardId) => ["campaign-reward-enrolments", id] as const;

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useRewards() {
  const results = useQueries({
    queries: REWARD_DEFINITIONS.map((def) => ({
      queryKey: rewardKey(def.id),
      queryFn: def.getSettings,
      select: (data: unknown) => (data as ApiEnvelope<WelcomeBonusSettings>)?.data,
    })),
  });

  const rewards: Reward[] = [];
  results.forEach((r, i) => {
    if (r.data) {
      const def = REWARD_DEFINITIONS[i];
      rewards.push({ id: def.id, name: def.name, description: def.description, settings: r.data });
    }
  });

  return {
    rewards,
    isLoading: results.some((r) => r.isLoading),
    // Only treat it as a page-level error when nothing could be loaded.
    isError: results.length > 0 && results.every((r) => r.isError),
    failedCount: results.filter((r) => r.isError).length,
    refetch: () => results.forEach((r) => r.refetch()),
  };
}

export function useRewardEnrolments(
  rewardId: RewardId | null,
  filters: RewardEnrolmentsFilter,
  enabled = true,
) {
  const params = buildEnrolmentParams(filters);

  return useQuery({
    queryKey: [...enrolmentsKey(rewardId as RewardId), params] as const,
    queryFn: () => getDefinition(rewardId as RewardId).getEnrolments(params),
    enabled: enabled && !!rewardId,
    placeholderData: (prev) => prev,
    select: (data: unknown): RewardEnrolmentListResult => {
      const page = (data as ApiEnvelope<PagedData<RewardEnrolment>>)?.data;
      return {
        items: page?.items ?? [],
        totalCount: page?.totalCount ?? 0,
        pageNumber: page?.pageNumber ?? 1,
        pageSize: page?.pageSize ?? Number(params.PageSize),
        totalPages: Math.max(1, page?.totalPages ?? 1),
      };
    },
  });
}

// Total per status (key "all" = every enrolment). Each request asks for a
// single row and reads totalCount, so it stays cheap however large the list.
export function useRewardEnrolmentCounts(rewardId: RewardId | null, statuses: string[]) {
  const keys = ["all", ...statuses];
  const results = useQueries({
    queries: keys.map((status) => {
      const params = buildEnrolmentParams({ status, pageNumber: 1, pageSize: 1 });
      return {
        queryKey: [...enrolmentsKey(rewardId as RewardId), "count", status] as const,
        queryFn: () => getDefinition(rewardId as RewardId).getEnrolments(params),
        enabled: !!rewardId,
        staleTime: 60_000,
        select: (data: unknown) =>
          (data as ApiEnvelope<PagedData<RewardEnrolment>>)?.data?.totalCount ?? 0,
      };
    }),
  });

  const counts: Record<string, number | undefined> = {};
  keys.forEach((k, i) => {
    counts[k] = results[i]?.data;
  });
  return counts;
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useUpdateReward(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: RewardId; payload: UpdateWelcomeBonusPayload }) =>
      getDefinition(id).updateSettings(payload),
    onSuccess: (data, { id }) => {
      queryClient.invalidateQueries({ queryKey: rewardKey(id) });
      toast.success((data as ApiEnvelope<unknown>)?.message || "Reward updated successfully");
      onSuccess?.();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
