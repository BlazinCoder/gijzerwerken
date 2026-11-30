"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  duration?: number;
}

// useLayoutEffect geeft in React 18 een waarschuwing tijdens de prerender
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * De server-HTML bevat altijd de eindwaarde (crawlers, linkpreviews, no-JS).
 * Client-side, vóór de eerste paint na hydratie:
 * - staat de teller al in beeld → hij blijft op de eindwaarde (geen 100 → 0 → 100-flits);
 * - staat hij buiten beeld → terug naar 0 (onzichtbaar) en optellen zodra hij in beeld komt;
 * - prefers-reduced-motion → altijd de eindwaarde.
 */
export default function AnimatedCounter({
  target,
  suffix = "",
  duration = 2000,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [shouldAnimate, setShouldAnimate] = useState(false);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;
    if (visible) return;
    el.textContent = 0 + suffix;
    setShouldAnimate(true);
  }, [suffix]);

  useEffect(() => {
    if (!shouldAnimate || !isInView || !ref.current) return;

    let frameId: number;
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      if (ref.current) {
        ref.current.textContent = Math.round(eased * target) + suffix;
      }
      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [shouldAnimate, isInView, target, suffix, duration]);

  return (
    <span
      ref={ref}
      style={{ fontVariantNumeric: "tabular-nums" }}
      className="inline-block min-w-[3ch]"
    >
      {`${target}${suffix}`}
    </span>
  );
}
