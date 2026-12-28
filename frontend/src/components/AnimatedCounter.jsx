import { useEffect, useState } from "react";

export default function AnimatedCounter({ value, decimals = 0, suffix = "", duration = 900 }) {
  const numericTarget = Number(value);
  const isValid = Number.isFinite(numericTarget);
  const [display, setDisplay] = useState(isValid ? 0 : value);

  useEffect(() => {
    if (!isValid) {
      setDisplay(value);
      return;
    }
    let start = null;
    let rafId = null;

    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setDisplay(numericTarget * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(numericTarget);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, isValid, duration, value]);

  if (!isValid) return <>{value}</>;
  return (
    <>
      {decimals > 0 ? Number(display).toFixed(decimals) : Math.round(display).toLocaleString()}
      {suffix}
    </>
  );
}
