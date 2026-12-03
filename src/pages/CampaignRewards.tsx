import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Gift, Loader2, MoreHorizontal, Pencil, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useRewards } from "@/hooks/useCampaignQueries";
import { EditRewardDialog } from "@/components/campaign/EditRewardDialog";
import { RewardDetailsSheet } from "@/components/campaign/RewardDetailsSheet";
import { formatDateTime, formatNgn } from "@/components/campaign/format";
import { Reward, RewardId } from "@/types/campaign";

const COLUMN_COUNT = 5;

export default function CampaignRewards() {
  const navigate = useNavigate();
  const { rewards, isLoading, isError, failedCount, refetch } = useRewards();

  // Store ids, not objects, so the sheet/dialog always see fresh data after a refetch.
  const [viewing, setViewing] = useState<RewardId | null>(null);
  const [editing, setEditing] = useState<RewardId | null>(null);

  const viewingReward = rewards.find((r) => r.id === viewing) ?? null;
  const editingReward = rewards.find((r) => r.id === editing) ?? null;

  const goToEnrolments = (id: RewardId) => navigate(`/campaign/rewards/${id}/enrolments`);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title">Rewards</h1>
        <p className="page-description">Manage campaign rewards and view user enrolments</p>
      </div>

      {!isLoading && !isError && failedCount > 0 && (
        <div className="flex items-center justify-between rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm">
          <span>
            {failedCount} reward{failedCount === 1 ? "" : "s"} couldn't be loaded.
          </span>
          <Button variant="ghost" size="sm" onClick={refetch}>
            <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      <div className="content-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Reward</th>
              <th>Status</th>
              <th>Bonus</th>
              <th>Launch Date</th>
              <th className="text-right">Actions</th>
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
                  <p className="text-destructive">Failed to load rewards. Please try again.</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={refetch}>
                    <RefreshCw className="mr-2 h-3.5 w-3.5" /> Retry
                  </Button>
                </td>
              </tr>
            )}
            {!isLoading && !isError && rewards.length === 0 && failedCount === 0 && (
              <tr>
                <td colSpan={COLUMN_COUNT} className="py-12 text-center text-sm text-muted-foreground">
                  No rewards configured.
                </td>
              </tr>
            )}
            {!isLoading &&
              rewards.map((reward) => (
                <RewardRow
                  key={reward.id}
                  reward={reward}
                  onView={() => setViewing(reward.id)}
                  onViewEnrolments={() => goToEnrolments(reward.id)}
                  onEdit={() => setEditing(reward.id)}
                />
              ))}
          </tbody>
        </table>
      </div>

      <RewardDetailsSheet
        reward={viewingReward}
        open={!!viewingReward}
        onOpenChange={(open) => !open && setViewing(null)}
        onViewEnrolments={() => viewingReward && goToEnrolments(viewingReward.id)}
        onEdit={() => {
          if (!viewingReward) return;
          setViewing(null);
          setEditing(viewingReward.id);
        }}
      />

      <EditRewardDialog
        reward={editingReward}
        open={!!editingReward}
        onOpenChange={(open) => !open && setEditing(null)}
      />
    </div>
  );
}

function RewardRow({
  reward,
  onView,
  onViewEnrolments,
  onEdit,
}: {
  reward: Reward;
  onView: () => void;
  onViewEnrolments: () => void;
  onEdit: () => void;
}) {
  const s = reward.settings;
  return (
    <tr className="cursor-pointer" onClick={onView}>
      <td>
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Gift className="h-4 w-4 text-primary" />
          </div>
          <span className="text-sm font-medium">{reward.name}</span>
        </div>
      </td>
      <td>
        <StatusBadge status={s.enabled ? "success" : "neutral"}>{s.enabled ? "Enabled" : "Disabled"}</StatusBadge>
      </td>
      <td className="text-sm font-medium">{formatNgn(s.bonusNgn)}</td>
      <td className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(s.launchAtUtc)}</td>
      <td className="text-right" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost" aria-label={`Actions for ${reward.name}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onView}>
              <Eye className="mr-2 h-4 w-4" /> View Details
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onViewEnrolments}>
              <Users className="mr-2 h-4 w-4" /> View Enrolments
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onEdit}>
              <Pencil className="mr-2 h-4 w-4" /> Edit Reward
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}
