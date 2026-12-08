import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Fallback shown while a lazily loaded page is downloading.
export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div
      className={cn("flex items-center justify-center", fullScreen ? "min-h-screen" : "py-24")}
      role="status"
      aria-label="Loading page"
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}
