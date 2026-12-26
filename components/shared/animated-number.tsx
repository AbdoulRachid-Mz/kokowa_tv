"use client";

// Nombre qui défile vers sa nouvelle valeur. Avec `trendKey`, il passe au vert ou
// au rouge quelques secondes et affiche l'écart (« +3 ») quand la valeur change.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

const number = new Intl.NumberFormat("fr-FR");
const COUNT_S = 0.8;
const TREND_MS = 4000;

interface AnimatedNumberProps {
  value: number;
  /** Ce que mesure le nombre (ex. la période) : s'il change, l'écart n'est pas une évolution. */
  trendKey?: string;
  className?: string;
}

export function AnimatedNumber({ value, trendKey, className }: AnimatedNumberProps) {
  const text = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reduceMotion = useReducedMotion();
  const delta = useTrend(value, trendKey);

  // Avant l'affichage : la valeur finale n'apparaît pas un instant avant le défilement
  useLayoutEffect(() => {
    const write = (current: number) => {
      shown.current = current;
      if (text.current) text.current.textContent = number.format(Math.round(current));
    };
    if (reduceMotion || shown.current === value) {
      write(value);
      return;
    }
    write(shown.current);
    const controls = animate(shown.current, value, { duration: COUNT_S, ease: "easeOut", onUpdate: write });
    return () => controls.stop();
  }, [value, reduceMotion]);

  const Arrow = delta > 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1.5 tabular-nums transition-colors duration-500",
        delta > 0 && "text-green-700 dark:text-green-400",
        delta < 0 && "text-red-700 dark:text-red-400",
        className,
      )}
    >
      {/* Le lecteur d'écran lit la valeur exacte, pas le défilement */}
      <span ref={text} aria-hidden />
      <span className="sr-only">{number.format(value)}</span>
      {delta !== 0 && (
        <span
          key={value}
          aria-hidden
          className={cn(
            "inline-flex items-center text-xs font-medium motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500",
            delta > 0 ? "motion-safe:slide-in-from-bottom-2" : "motion-safe:slide-in-from-top-2",
          )}
        >
          <Arrow className="size-3" />
          {number.format(Math.abs(delta))}
        </span>
      )}
    </span>
  );
}

/** Écart avec la valeur précédente, remis à 0 après quelques secondes. */
function useTrend(value: number, trendKey?: string): number {
  const last = useRef({ value, trendKey });
  const [delta, setDelta] = useState(0);

  useEffect(() => {
    const before = last.current;
    last.current = { value, trendKey };
    const comparable = trendKey !== undefined && before.trendKey === trendKey;
    setDelta(comparable ? value - before.value : 0);
    const timer = setTimeout(() => setDelta(0), TREND_MS);
    return () => clearTimeout(timer);
  }, [value, trendKey]);

  return delta;
}
