import type { ReactNode } from "react";
import { useLocation } from "react-router";
import { ErrorBoundary } from "@/core/components/ErrorBoundary";

/**
 * Catches a page that fails to draw, so the app's frame and nav stay and the
 * error screen shows its message (decision 0095). Keyed by the path, so
 * going to another page starts it afresh.
 */
export function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <ErrorBoundary key={pathname}>{children}</ErrorBoundary>;
}
