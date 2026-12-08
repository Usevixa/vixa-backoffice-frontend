import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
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
import { useUpdateVaultAlertConfig } from "@/hooks/useVaultQueries";
import { VaultAlertConfig } from "@/types/vault";
import { formatCooldown } from "./vaultUtils";

const COOLDOWN_MIN = 1;
const COOLDOWN_MAX = 10080; // 7 days
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ThresholdRow = { key: number; token: string; minAvailable: string };

type FormState = {
  enabled: boolean;
  cooldownMinutes: string;
  emails: string[];
  thresholds: ThresholdRow[];
};

type FormErrors = {
  cooldownMinutes?: string;
  emailInput?: string;
  emails?: string;
  thresholds?: Record<number, { token?: string; minAvailable?: string }>;
};

let rowKey = 0;
const nextKey = () => ++rowKey;

function toForm(config: VaultAlertConfig | undefined): FormState {
  return {
    enabled: config?.enabled ?? false,
    cooldownMinutes: config ? String(config.cooldownMinutes) : "360",
    emails: config?.alertEmails ?? [],
    thresholds: (config?.thresholds ?? []).map((t) => ({
      key: nextKey(),
      token: t.token,
      minAvailable: String(t.minAvailable),
    })),
  };
}

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};

  const cooldown = Number(form.cooldownMinutes);
  if (!Number.isInteger(cooldown) || cooldown < COOLDOWN_MIN || cooldown > COOLDOWN_MAX) {
    errors.cooldownMinutes = `Enter a whole number between ${COOLDOWN_MIN} and ${COOLDOWN_MAX.toLocaleString()}.`;
  }

  if (form.enabled && form.emails.length === 0) {
    errors.emails = "Add at least one email so alerts have somewhere to go.";
  }

  const rowErrors: NonNullable<FormErrors["thresholds"]> = {};
  const seen = new Map<string, number>();
  form.thresholds.forEach((row) => {
    const e: { token?: string; minAvailable?: string } = {};
    const token = row.token.trim().toUpperCase();
    if (!token) e.token = "Required.";
    else if (seen.has(token)) e.token = "Duplicate token.";
    else seen.set(token, row.key);

    const min = Number(row.minAvailable);
    if (row.minAvailable.trim() === "" || !Number.isFinite(min) || min < 0) {
      e.minAvailable = "Must be 0 or more.";
    }
    if (e.token || e.minAvailable) rowErrors[row.key] = e;
  });
  if (Object.keys(rowErrors).length) errors.thresholds = rowErrors;

  return errors;
}

const hasErrors = (e: FormErrors) =>
  !!(e.cooldownMinutes || e.emails || e.emailInput || (e.thresholds && Object.keys(e.thresholds).length));

interface EditAlertConfigDialogProps {
  config: VaultAlertConfig | undefined;
  // Tokens held in the watched vault, offered as suggestions.
  tokenSuggestions: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditAlertConfigDialog({ config, tokenSuggestions, open, onOpenChange }: EditAlertConfigDialogProps) {
  const [form, setForm] = useState<FormState>(() => toForm(config));
  const [emailInput, setEmailInput] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  // Re-populate each time the dialog opens; not on background refetches.
  useEffect(() => {
    if (open) {
      setForm(toForm(config));
      setEmailInput("");
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const updateMutation = useUpdateVaultAlertConfig(() => onOpenChange(false));

  const addEmail = () => {
    const email = emailInput.trim().toLowerCase();
    if (!email) return;
    if (!EMAIL_RE.test(email)) {
      setErrors((e) => ({ ...e, emailInput: "Enter a valid email address." }));
      return;
    }
    if (form.emails.includes(email)) {
      setErrors((e) => ({ ...e, emailInput: "Already in the list." }));
      return;
    }
    setForm((f) => ({ ...f, emails: [...f.emails, email] }));
    setEmailInput("");
    setErrors((e) => ({ ...e, emailInput: undefined, emails: undefined }));
  };

  const removeEmail = (email: string) =>
    setForm((f) => ({ ...f, emails: f.emails.filter((x) => x !== email) }));

  const updateRow = (key: number, patch: Partial<ThresholdRow>) => {
    setForm((f) => ({ ...f, thresholds: f.thresholds.map((r) => (r.key === key ? { ...r, ...patch } : r)) }));
    if (errors.thresholds?.[key]) {
      setErrors((e) => {
        const next = { ...e.thresholds };
        delete next[key];
        return { ...e, thresholds: next };
      });
    }
  };

  const addRow = () =>
    setForm((f) => ({ ...f, thresholds: [...f.thresholds, { key: nextKey(), token: "", minAvailable: "" }] }));

  const removeRow = (key: number) =>
    setForm((f) => ({ ...f, thresholds: f.thresholds.filter((r) => r.key !== key) }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // An email typed but not added yet is almost certainly meant to be included.
    if (emailInput.trim()) {
      setErrors((x) => ({ ...x, emailInput: "Press Add (or clear the field) before saving." }));
      return;
    }
    const found = validate(form);
    setErrors(found);
    if (hasErrors(found)) return;

    updateMutation.mutate({
      enabled: form.enabled,
      cooldownMinutes: Number(form.cooldownMinutes),
      alertEmails: form.emails,
      thresholds: form.thresholds.map((r) => ({
        token: r.token.trim().toUpperCase(),
        minAvailable: Number(r.minAvailable),
      })),
    });
  };

  const handleOpenChange = (next: boolean) => {
    if (updateMutation.isPending) return; // don't close mid-save
    onOpenChange(next);
  };

  // Tokens being dropped compared with what's saved — the PUT removes them.
  const keptTokens = new Set(form.thresholds.map((r) => r.token.trim().toUpperCase()));
  const removedTokens = (config?.thresholds ?? []).map((t) => t.token).filter((t) => !keptTokens.has(t));

  const cooldownNum = Number(form.cooldownMinutes);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Low-Balance Alerts</DialogTitle>
          <DialogDescription>
            Email the alert list when a token in the payout vault drops below its threshold.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Enabled */}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="alerts-enabled">Alerting enabled</Label>
              <p className="text-xs text-muted-foreground">Master switch for all low-balance emails.</p>
            </div>
            <Switch
              id="alerts-enabled"
              checked={form.enabled}
              onCheckedChange={(v) => {
                setForm((f) => ({ ...f, enabled: v }));
                if (!v) setErrors((e) => ({ ...e, emails: undefined }));
              }}
            />
          </div>

          {/* Cooldown */}
          <div className="space-y-2">
            <Label htmlFor="alerts-cooldown">Cooldown (minutes) *</Label>
            <div className="flex items-center gap-3">
              <Input
                id="alerts-cooldown"
                type="number"
                inputMode="numeric"
                min={COOLDOWN_MIN}
                max={COOLDOWN_MAX}
                step={1}
                className="w-40"
                value={form.cooldownMinutes}
                onChange={(e) => {
                  setForm((f) => ({ ...f, cooldownMinutes: e.target.value }));
                  setErrors((x) => ({ ...x, cooldownMinutes: undefined }));
                }}
              />
              {Number.isInteger(cooldownNum) && cooldownNum >= COOLDOWN_MIN && cooldownNum <= COOLDOWN_MAX && (
                <span className="text-sm text-muted-foreground">= {formatCooldown(cooldownNum)}</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Wait this long before re-alerting a token that's still low (max 7 days). A recovery re-arms it immediately.
            </p>
            {errors.cooldownMinutes && <p className="text-xs text-destructive">{errors.cooldownMinutes}</p>}
          </div>

          {/* Emails */}
          <div className="space-y-2">
            <Label htmlFor="alerts-email">Alert emails{form.enabled && " *"}</Label>
            <div className="flex gap-2">
              <Input
                id="alerts-email"
                type="email"
                placeholder="ops@usevixa.com"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setErrors((x) => ({ ...x, emailInput: undefined }));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addEmail();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={addEmail}>
                Add
              </Button>
            </div>
            {errors.emailInput && <p className="text-xs text-destructive">{errors.emailInput}</p>}
            {form.emails.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {form.emails.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 py-0.5 pl-3 pr-1 text-sm"
                  >
                    {email}
                    <button
                      type="button"
                      onClick={() => removeEmail(email)}
                      className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`Remove ${email}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            {errors.emails && <p className="text-xs text-destructive">{errors.emails}</p>}
          </div>

          {/* Thresholds */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Thresholds</Label>
              <Button type="button" variant="outline" size="sm" onClick={addRow}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add token
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Alert when a token's available balance falls below its minimum.
            </p>

            {form.thresholds.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
                No thresholds — nothing will be watched.
              </p>
            ) : (
              <div className="space-y-2">
                <datalist id="vault-token-suggestions">
                  {tokenSuggestions.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 px-1 text-xs text-muted-foreground">
                  <span>Token</span>
                  <span>Alert below</span>
                  <span className="w-9" />
                </div>
                {form.thresholds.map((row) => {
                  const rowErr = errors.thresholds?.[row.key];
                  return (
                    <div key={row.key} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2">
                      <div>
                        <Input
                          list="vault-token-suggestions"
                          placeholder="e.g. USDT_SOL"
                          className="font-mono uppercase"
                          value={row.token}
                          onChange={(e) => updateRow(row.key, { token: e.target.value })}
                          aria-label="Token"
                        />
                        {rowErr?.token && <p className="mt-1 text-xs text-destructive">{rowErr.token}</p>}
                      </div>
                      <div>
                        <Input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          placeholder="0"
                          value={row.minAvailable}
                          onChange={(e) => updateRow(row.key, { minAvailable: e.target.value })}
                          aria-label="Minimum available balance"
                        />
                        {rowErr?.minAvailable && (
                          <p className="mt-1 text-xs text-destructive">{rowErr.minAvailable}</p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-10 w-9 px-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeRow(row.key)}
                        aria-label={`Remove ${row.token || "threshold"}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {removedTokens.length > 0 && (
              <p className="rounded-md bg-warning/10 px-3 py-2 text-xs text-warning">
                Saving will stop watching: <span className="font-mono">{removedTokens.join(", ")}</span>
              </p>
            )}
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
            <Button type="submit" disabled={updateMutation.isPending}>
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
