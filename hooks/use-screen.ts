"use client";

import { useSyncExternalStore } from "react";

// Points de rupture de Tailwind
const BREAKPOINTS = [640, 768, 1024, 1280] as const;

function subscribe(onChange: () => void) {
  const queries = BREAKPOINTS.map((width) => window.matchMedia(`(min-width: ${width}px)`));
  queries.forEach((query) => query.addEventListener("change", onChange));
  return () => queries.forEach((query) => query.removeEventListener("change", onChange));
}

/** Dernier point de rupture atteint : ne change qu'en le franchissant, pas à chaque pixel. */
const getBreakpoint = () =>
  BREAKPOINTS.findLast((width) => window.matchMedia(`(min-width: ${width}px)`).matches) ?? 0;

const useBreakpoint = (serverValue: number) =>
  useSyncExternalStore(subscribe, getBreakpoint, () => serverValue);

export function useScreenSize() {
  const breakpoint = useBreakpoint(0);
  return {
    isSmallScreen: breakpoint < 640,
    isMediumScreen: breakpoint === 640,
    isMobile: breakpoint < 768,
    isTablet: breakpoint === 768,
    isDesktop: breakpoint >= 1024,
    isXLargeScreen: breakpoint >= 1280,
  };
}

/** Pour la barre latérale : considérée sur ordinateur tant que l'écran n'est pas connu. */
export const useIsMobile = () => useBreakpoint(1024) < 768;
