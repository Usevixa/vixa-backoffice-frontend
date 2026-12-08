import { lazy, type ComponentType } from "react";

const RELOAD_FLAG = "vixa:chunk-reload";

// React.lazy for route pages, with recovery from stale deploys.
//
// After a new deployment, a tab that was opened before it still references
// the old JS file names. When that tab navigates to a page it hasn't loaded
// yet, the old file no longer exists and the import fails. Reloading once
// picks up the new build; the session flag stops a reload loop if the
// failure is something else (e.g. the network is down).
export function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      const module = await importer();
      sessionStorage.removeItem(RELOAD_FLAG);
      return module;
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_FLAG)) {
        sessionStorage.setItem(RELOAD_FLAG, "1");
        window.location.reload();
        // Keep Suspense showing its fallback while the page reloads.
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}
