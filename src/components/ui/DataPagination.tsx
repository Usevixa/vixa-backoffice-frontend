import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type PageToken = number | "ellipsis-start" | "ellipsis-end";

// Windowed page list: always first and last, `siblings` either side of the
// current page, and ellipses for the gaps — e.g. 1 … 41 42 43 … 5000.
// Always the same length once there are enough pages, so the bar doesn't jump.
function getPageWindow(current: number, total: number, siblings = 1): PageToken[] {
  const maxVisible = siblings * 2 + 5; // first, last, current, 2 ellipses, siblings
  if (total <= maxVisible) return Array.from({ length: total }, (_, i) => i + 1);

  const showStartEllipsis = current - siblings > 3;
  const showEndEllipsis = current + siblings < total - 2;

  if (!showStartEllipsis) {
    const head = Array.from({ length: maxVisible - 2 }, (_, i) => i + 1);
    return [...head, "ellipsis-end", total];
  }
  if (!showEndEllipsis) {
    const tail = Array.from({ length: maxVisible - 2 }, (_, i) => total - (maxVisible - 3) + i);
    return [1, "ellipsis-start", ...tail];
  }
  const middle = Array.from({ length: siblings * 2 + 1 }, (_, i) => current - siblings + i);
  return [1, "ellipsis-start", ...middle, "ellipsis-end", total];
}

const nf = new Intl.NumberFormat("en-US");

// Show a "Go to page" box only when paging through long lists.
const JUMP_THRESHOLD = 10;

interface DataPaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  disabled?: boolean;
  className?: string;
}

// Table footer: place it inside the table's .content-card, after the table.
// Renders nothing when there are no rows.
export function DataPagination({
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [20, 50, 100],
  disabled = false,
  className,
}: DataPaginationProps) {
  const [jumpValue, setJumpValue] = useState(String(page));
  useEffect(() => setJumpValue(String(page)), [page]);

  if (totalCount <= 0) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);

  const go = (p: number) => {
    const clamped = Math.min(Math.max(1, p), safeTotalPages);
    if (clamped !== page) onPageChange(clamped);
  };

  const submitJump = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(jumpValue, 10);
    if (Number.isFinite(n)) go(n);
    setJumpValue(String(Number.isFinite(n) ? Math.min(Math.max(1, n), safeTotalPages) : page));
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      {/* Range + rows per page */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground">
        <span className="whitespace-nowrap">
          Showing <span className="font-medium text-foreground">{nf.format(from)}</span>–
          <span className="font-medium text-foreground">{nf.format(to)}</span> of{" "}
          <span className="font-medium text-foreground">{nf.format(totalCount)}</span>
        </span>
        {onPageSizeChange && (
          <label className="flex items-center gap-2 whitespace-nowrap">
            Rows per page
            <Select
              value={String(pageSize)}
              onValueChange={(v) => onPageSizeChange(Number(v))}
              disabled={disabled}
            >
              <SelectTrigger className="h-8 w-[70px] text-foreground" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        )}
      </div>

      {/* Page navigation */}
      {safeTotalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={disabled || page <= 1}
            onClick={() => go(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {/* Numbers on wider screens; a plain "Page x of y" on phones */}
          <div className="hidden items-center gap-1 sm:flex">
            {getPageWindow(page, safeTotalPages).map((token) =>
              typeof token === "number" ? (
                <button
                  key={token}
                  type="button"
                  onClick={() => go(token)}
                  disabled={disabled}
                  aria-current={token === page ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm tabular-nums transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                    token === page
                      ? "bg-primary font-medium text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {nf.format(token)}
                </button>
              ) : (
                <span
                  key={token}
                  className="inline-flex h-8 w-6 items-center justify-center text-muted-foreground"
                  aria-hidden="true"
                >
                  …
                </span>
              ),
            )}
          </div>
          <span className="px-2 text-muted-foreground sm:hidden">
            Page <span className="font-medium text-foreground">{nf.format(page)}</span> of{" "}
            {nf.format(safeTotalPages)}
          </span>

          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={disabled || page >= safeTotalPages}
            onClick={() => go(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {safeTotalPages > JUMP_THRESHOLD && (
            <form
              onSubmit={submitJump}
              className="ml-2 hidden items-center gap-2 border-l border-border pl-3 text-muted-foreground md:flex"
            >
              <span className="whitespace-nowrap">Go to</span>
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={safeTotalPages}
                value={jumpValue}
                onChange={(e) => setJumpValue(e.target.value)}
                className="h-8 w-16 px-2 text-center text-foreground"
                disabled={disabled}
                aria-label="Go to page"
              />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-8 px-3"
                disabled={disabled || !jumpValue.trim() || Number(jumpValue) === page}
              >
                Go
              </Button>
            </form>
          )}
        </nav>
      )}
    </div>
  );
}
