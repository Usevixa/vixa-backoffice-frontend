import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUpdateReward } from "@/hooks/useCampaignQueries";
import { Reward } from "@/types/campaign";
import { isoToLocalInput, localInputToIso } from "./format";

interface EditRewardDialogProps {
  reward: Reward | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type FormState = {
  enabled: boolean;
  launchAt: string; // datetime-local value
  targetUsd: string;
  bonusNgn: string;
  windowDays: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

function toForm(reward: Reward | null): FormState {
  const s = reward?.settings;
  return {
    enabled: s?.enabled ?? false,
    launchAt: isoToLocalInput(s?.launchAtUtc),
    targetUsd: s?.targetUsd != null ? String(s.targetUsd) : "",
    bonusNgn: s?.bonusNgn != null ? String(s.bonusNgn) : "",
    windowDays: s?.windowDays != null ? String(s.windowDays) : "",
  };
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!form.launchAt || Number.isNaN(new Date(form.launchAt).getTime())) {
    errors.launchAt = "Launch date is required.";
  }
  const target = Number(form.targetUsd);
  if (form.targetUsd.trim() === "" || !Number.isFinite(target) || target <= 0) {
    errors.targetUsd = "Enter a target greater than 0.";
  }
  const bonus = Number(form.bonusNgn);
  if (form.bonusNgn.trim() === "" || !Number.isFinite(bonus) || bonus <= 0) {
    errors.bonusNgn = "Enter a bonus greater than 0.";
  }
  const days = Number(form.windowDays);
  if (form.windowDays.trim() === "" || !Number.isInteger(days) || days < 1) {
    errors.windowDays = "Enter a whole number of days (1 or more).";
  }
  return errors;
}

export function EditRewardDialog({ reward, open, onOpenChange }: EditRewardDialogProps) {
  const [form, setForm] = useState<FormState>(() => toForm(reward));
  const [errors, setErrors] = useState<FormErrors>({});

  // Re-populate from the latest settings each time the dialog opens (keyed on
  // id, not the object, so a background refetch doesn't wipe in-progress edits).
  useEffect(() => {
    if (open) {
      setForm(toForm(reward));
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reward?.id]);

  const updateMutation = useUpdateReward(() => onOpenChange(false));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reward) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    updateMutation.mutate({
      id: reward.id,
      payload: {
        enabled: form.enabled,
        launchAtUtc: localInputToIso(form.launchAt),
        targetUsd: Number(form.targetUsd),
        bonusNgn: Number(form.bonusNgn),
        windowDays: Number(form.windowDays),
      },
    });
  };

  const handleOpenChange = (next: boolean) => {
    if (updateMutation.isPending) return; // don't close mid-save
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {reward?.name ?? "Reward"}</DialogTitle>
          <DialogDescription>Update the settings for this reward.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="reward-enabled">Enabled</Label>
              <p className="text-xs text-muted-foreground">Turn the reward on or off for users.</p>
            </div>
            <Switch
              id="reward-enabled"
              checked={form.enabled}
              onCheckedChange={(v) => set("enabled", v)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reward-launch">Launch Date *</Label>
            <Input
              id="reward-launch"
              type="datetime-local"
              value={form.launchAt}
              onChange={(e) => set("launchAt", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Shown in your local time; saved as UTC.</p>
            {errors.launchAt && <p className="text-xs text-destructive">{errors.launchAt}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="reward-target">Target (USD) *</Label>
              <Input
                id="reward-target"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={form.targetUsd}
                onChange={(e) => set("targetUsd", e.target.value)}
              />
              {errors.targetUsd && <p className="text-xs text-destructive">{errors.targetUsd}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-bonus">Bonus (NGN) *</Label>
              <Input
                id="reward-bonus"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={form.bonusNgn}
                onChange={(e) => set("bonusNgn", e.target.value)}
              />
              {errors.bonusNgn && <p className="text-xs text-destructive">{errors.bonusNgn}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reward-window">Window (days) *</Label>
            <Input
              id="reward-window"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={form.windowDays}
              onChange={(e) => set("windowDays", e.target.value)}
            />
            <p className="text-xs text-muted-foreground">How long a user has to reach the target after enrolling.</p>
            {errors.windowDays && <p className="text-xs text-destructive">{errors.windowDays}</p>}
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending || !reward}>
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
