import { useWindowDimensions } from "react-native";
import { useMemo } from "react";

export type Breakpoint = "xs" | "sm" | "md" | "lg" | "xl";

const BREAKPOINTS: Record<Breakpoint, number> = {
  xs: 0,
  sm: 360,
  md: 480,
  lg: 768,
  xl: 1024,
};

export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  
  return useMemo(() => {
    if (width >= BREAKPOINTS.xl) return "xl";
    if (width >= BREAKPOINTS.lg) return "lg";
    if (width >= BREAKPOINTS.md) return "md";
    if (width >= BREAKPOINTS.sm) return "sm";
    return "xs";
  }, [width]);
}

export function useResponsiveValue<T>(values: Partial<Record<Breakpoint, T>>, fallback: T): T {
  const breakpoint = useBreakpoint();
  const breakpointOrder: Breakpoint[] = ["xs", "sm", "md", "lg", "xl"];
  const currentIndex = breakpointOrder.indexOf(breakpoint);
  
  for (let i = currentIndex; i >= 0; i--) {
    const bp = breakpointOrder[i];
    if (values[bp] !== undefined) {
      return values[bp];
    }
  }
  
  return fallback;
}

export function useScreenSize() {
  const { width, height } = useWindowDimensions();
  const breakpoint = useBreakpoint();
  
  return useMemo(() => ({
    width,
    height,
    breakpoint,
    isSmall: breakpoint === "xs" || breakpoint === "sm",
    isMedium: breakpoint === "md",
    isLarge: breakpoint === "lg" || breakpoint === "xl",
    isLandscape: width > height,
  }), [width, height, breakpoint]);
}