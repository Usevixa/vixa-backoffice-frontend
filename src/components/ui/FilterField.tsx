import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FilterFieldProps {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

// A filter control with a small label above it, for table filter bars.
// Put several in a `flex flex-wrap items-end gap-3` row.
export function FilterField({ label, htmlFor, className, children }: FilterFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
