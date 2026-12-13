import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

/**
 * Asks before leaving with unsaved picks (decisions 0017, 0023). The data
 * router's blocker holds every in-app navigation, links and Back alike
 * (browser, or Android's gesture); closing the window gets the browser's
 * own prompt. `onLeave` gets `proceed`, which finishes the navigation, and
 * `stay`, which cancels it.
 */
export function useUnsavedGuard(
  unsaved: boolean,
  onLeave: (proceed: () => void, stay: () => void) => void,
) {
  const leave = useRef(onLeave);
  useEffect(() => {
    leave.current = onLeave;
  });

  const blocker = useBlocker(unsaved);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    leave.current(
      () => blocker.proceed(),
      () => blocker.reset(),
    );
  }, [blocker]);

  useEffect(() => {
    if (!unsaved) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [unsaved]);
}
