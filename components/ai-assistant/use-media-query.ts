import { useCallback, useSyncExternalStore } from "react";

/** The panel fills the screen here. Keep in step with ChatPanel.module.css. */
export const FULL_SCREEN = "(max-width: 767px), (max-height: 480px)";

export function useMediaQuery(query: string) {
  const subscribe = useCallback((onChange: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
