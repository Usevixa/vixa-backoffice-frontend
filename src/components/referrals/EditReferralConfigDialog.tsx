import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { useUpdateReferralConfig } from "@/hooks/useReferralQueries";
import { ReferralConfig } from "@/types/referral";
import { splitEmails } from "./referralFormat";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_TOKEN = "{code}";

// Rates are edited as percentages and sent as fractions (50 → 0.5).
type FormState = {
  enabled: boolean;
  tier1Pct: string;
  tier1Days: string;
  tier2Pct: string;
  earningDays: string;
  activationWindowDays: string;
  minCashoutUsd: string;
  emails: string[];
  shareMessageTemplate: string;
};

type Field = keyof Omit<FormState, "enabled" | "emails">;
type FormErrors = Partial<Record<Field | "emailInput", string>>;

const pct = (rate: number | undefined) => (rate == null ? "" : String(+(rate * 100).toFixed(4)));

function toForm(c: ReferralConfig | undefined): FormState {
  return {
    enabled: c?.enabled ?? false,
    tier1Pct: pct(c?.tier1Rate),
    tier1Days: c ? String(c.tier1Days) : "",
    tier2Pct: pct(c?.tier2Rate),
    earningDays: c ? String(c.earningDays) : "",
    activationWindowDays: c?.activationWindowDays != null ? String(c.activationWindowDays) : "",
    minCashoutUsd: c ? String(c.minCashoutUsd) : "",
    emails: splitEmails(c?.adminAlertEmailsCsv),
    shareMessageTemplate: c?.shareMessageTemplate ?? "",
  };
}

const isWhole = (v: string) => v.trim() !== "" && Number.isInteger(Number(v));

// Mirrors the API's own checks, so most mistakes are caught before saving.
function validate(f: FormState): FormErrors {
  const e: FormErrors = {};
  for (const key of ["tier1Pct", "tier2Pct"] as const) {
    const n = Number(f[key]);
    if (f[key].trim() === "" || !Number.isFinite(n) || n < 0 || n > 100) e[key] = "Enter a percentage from 0 to 100.";
  }
  if (!isWhole(f.tier1Days) || Number(f.tier1Days) < 0) e.tier1Days = "Enter a whole number of days, 0 or more.";
  if (!isWhole(f.earningDays)) e.earningDays = "Enter a whole number of days.";
  else if (!e.tier1Days && Number(f.earningDays) < Number(f.tier1Days))
    e.earningDays = "Must be at least the first period.";
  if (f.activationWindowDays.trim() !== "" && (!isWhole(f.activationWindowDays) || Number(f.activationWindowDays) < 1))
    e.activationWindowDays = "Enter 1 or more, or leave empty for no limit.";
  const min = Number(f.minCashoutUsd);
  if (f.minCashoutUsd.trim() === "" || !Number.isFinite(min) || min <= 0) e.minCashoutUsd = "Must be above 0.";
  if (!f.shareMessageTemplate.includes(CODE_TOKEN))
    e.shareMessageTemplate = `Must contain ${CODE_TOKEN}, where the customer's code goes.`;
  return e;
}

interface EditReferralConfigDialogProps {
  config: ReferralConfig | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditReferralConfigDialog({ config, open, onOpenChange }: EditReferralConfigDialogProps) {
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

  const updateMutation = useUpdateReferralConfig(() => onOpenChange(false));

  const set = (key: Field, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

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
    setErrors((e) => ({ ...e, emailInput: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      setErrors((x) => ({ ...x, emailInput: "Press Add (or clear the field) before saving." }));
      return;
    }
    const found = validate(form);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    // PUT replaces the whole record, so every field is sent.
    updateMutation.mutate({
      enabled: form.enabled,
      tier1Rate: +(Number(form.tier1Pct) / 100).toFixed(6),
      tier1Days: Number(form.tier1Days),
      tier2Rate: +(Number(form.tier2Pct) / 100).toFixed(6),
      earningDays: Number(form.earningDays),
      activationWindowDays: form.activationWindowDays.trim() === "" ? null : Number(form.activationWindowDays),
      minCashoutUsd: Number(form.minCashoutUsd),
      adminAlertEmailsCsv: form.emails.join(","),
      shareMessageTemplate: form.shareMessageTemplate,
    });
  };

  const handleOpenChange = (next: boolean) => {
    if (updateMutation.isPending) return; // don't close mid-save
    onOpenChange(next);
  };

  const numberField = (key: Field, label: string, opts: { suffix?: string; step?: string; hint?: string; placeholder?: string }) => (
    <div className="space-y-1.5">
      <Label htmlFor={`ref-${key}`}>{label}</Label>
      <div className="relative">
        <Input
          id={`ref-${key}`}
          type="number"
          inputMode="decimal"
          step={opts.step ?? "any"}
          min={0}
          placeholder={opts.placeholder}
          className={opts.suffix ? "pr-12" : undefined}
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
        />
        {opts.suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
            {opts.suffix}
          </span>
        )}
      </div>
      {errors[key] ? (
        <p className="text-xs text-destructive">{errors[key]}</p>
      ) : (
        opts.hint && <p className="text-xs text-muted-foreground">{opts.hint}</p>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Referral Settings</DialogTitle>
          <DialogDescription>
            Rate and day changes apply to referrals that become active after you save.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="ref-enabled">Programme enabled</Label>
              <p className="text-xs text-muted-foreground">Turn the referral programme on or off.</p>
            </div>
            <Switch
              id="ref-enabled"
              checked={form.enabled}
              onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {numberField("tier1Pct", "Share in the first period *", { suffix: "%", hint: "Of VIXA's fee on the referee's withdrawals." })}
            {numberField("tier1Days", "First period *", { suffix: "days", step: "1" })}
            {numberField("tier2Pct", "Share after the first period *", { suffix: "%" })}
            {numberField("earningDays", "Total earning period *", { suffix: "days", step: "1", hint: "Counted from activation." })}
            {numberField("activationWindowDays", "Days to pass verification", {
              suffix: "days",
              step: "1",
              placeholder: "No limit",
              hint: "Leave empty for no limit.",
            })}
            {numberField("minCashoutUsd", "Minimum cash-out *", { suffix: "USD" })}
          </div>

          {/* Alert emails */}
          <div className="space-y-2">
            <Label htmlFor="ref-email">Cash-out alert emails</Label>
            <div className="flex gap-2">
              <Input
                id="ref-email"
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
            <p className="text-xs text-muted-foreground">Emailed whenever a customer requests a cash-out.</p>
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
                      onClick={() => setForm((f) => ({ ...f, emails: f.emails.filter((x) => x !== email) }))}
                      className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`Remove ${email}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Share message */}
          <div className="space-y-2">
            <Label htmlFor="ref-share">Share message *</Label>
            <Textarea
              id="ref-share"
              rows={3}
              value={form.shareMessageTemplate}
              onChange={(e) => set("shareMessageTemplate", e.target.value)}
            />
            {errors.shareMessageTemplate ? (
              <p className="text-xs text-destructive">{errors.shareMessageTemplate}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                What customers send when sharing their code. {CODE_TOKEN} is replaced with their code.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={updateMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save settings
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
