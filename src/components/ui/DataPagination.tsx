import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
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
function getPageWindow(current: number, total: number, siblings = 1): PageToken[] {
  const maxVisible = siblings * 2 + 5; // first, last, current, 2 ellipses, siblings
  if (total <= maxVisible) return Array.from({ length: total }, (_, i) => i + 1);

  const start = Math.max(2, current - siblings);
  const end = Math.min(total - 1, current + siblings);
  const showStartEllipsis = start > 3;
  const showEndEllipsis = end < total - 2;

  const pages: PageToken[] = [1];
  if (showStartEllipsis) pages.push("ellipsis-start");
  else for (let p = 2; p < start; p++) pages.push(p);

  for (let p = start; p <= end; p++) pages.push(p);

  if (showEndEllipsis) pages.push("ellipsis-end");
  else for (let p = end + 1; p < total; p++) pages.push(p);

  pages.push(total);
  return pages;
}

const nf = new Intl.NumberFormat("en-US");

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

  const safeTotalPages = Math.max(1, totalPages);
  const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);

  const go = (p: number) => {
    const clamped = Math.min(Math.max(1, p), safeTotalPages);
    if (clamped !== page) onPageChange(clamped);
  };

  const submitJump = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(jumpValue, 10);
    if (Number.isFinite(n)) go(n);
    else setJumpValue(String(page));
  };

  return (
    <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between", className)}>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span>
          Showing <span className="font-medium text-foreground">{nf.format(from)}</span>–
          <span className="font-medium text-foreground">{nf.format(to)}</span> of{" "}
          <span className="font-medium text-foreground">{nf.format(totalCount)}</span>
        </span>
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span>Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => onPageSizeChange(Number(v))}
              disabled={disabled}
            >
              <SelectTrigger className="h-8 w-[76px]">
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
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-8 px-0"
          disabled={disabled || page <= 1}
          onClick={() => go(1)}
          aria-label="First page"
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-8 px-0"
          disabled={disabled || page <= 1}
          onClick={() => go(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {/* Page numbers: hidden on small screens, where the jump box is enough */}
        <div className="hidden items-center gap-1 sm:flex">
          {getPageWindow(page, safeTotalPages).map((token) =>
            typeof token === "number" ? (
              <Button
                key={token}
                variant={token === page ? "default" : "outline"}
                size="sm"
                className="h-8 min-w-8 px-2"
                disabled={disabled}
                onClick={() => go(token)}
                aria-current={token === page ? "page" : undefined}
              >
                {nf.format(token)}
              </Button>
            ) : (
              <span key={token} className="px-1 text-sm text-muted-foreground">
                …
              </span>
            ),
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-8 w-8 px-0"
          disabled={disabled || page >= safeTotalPages}
          onClick={() => go(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-8 px-0"
          disabled={disabled || page >= safeTotalPages}
          onClick={() => go(safeTotalPages)}
          aria-label="Last page"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>

        <form onSubmit={submitJump} className="ml-1 flex items-center gap-2 text-sm text-muted-foreground">
          <span>Page</span>
          <Input
            type="number"
            min={1}
            max={safeTotalPages}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            onBlur={submitJump}
            className="h-8 w-20"
            disabled={disabled}
            aria-label="Go to page"
          />
          <span>of {nf.format(safeTotalPages)}</span>
        </form>
      </div>
    </div>
  );
}
