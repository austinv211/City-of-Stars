import { useEffect, useRef } from "react";

/**
 * Asks before leaving with unsaved picks (decision 0017). The app uses a
 * declarative router, which has no navigation blocker, so this covers the
 * ways off the sheet directly: closing the window (the browser's own
 * prompt), in-app links, and Back (browser, or Android's gesture), which
 * pops a sentinel history entry pushed while there are unsaved picks.
 * `onLeave` gets a `proceed` callback that finishes the navigation.
 */
export function useUnsavedGuard(
  unsaved: boolean,
  onLeave: (proceed: () => void) => void,
) {
  const leave = useRef(onLeave);
  useEffect(() => {
    leave.current = onLeave;
  });

  useEffect(() => {
    if (!unsaved) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    let leaving = false;
    const click = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
      if (link.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      leave.current(() => {
        leaving = true;
        window.history.pushState(null, "", link.href);
        window.dispatchEvent(new PopStateEvent("popstate"));
      });
    };
    window.history.pushState({ unsavedGuard: true }, "");
    const popState = () => {
      if (leaving) return;
      // Back popped the sentinel: put it back and ask.
      window.history.pushState({ unsavedGuard: true }, "");
      leave.current(() => {
        leaving = true;
        window.history.go(-2);
      });
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", popState);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", popState);
      if (
        !leaving &&
        (window.history.state as { unsavedGuard?: boolean } | null)?.unsavedGuard
      )
        window.history.back();
    };
  }, [unsaved]);
}
