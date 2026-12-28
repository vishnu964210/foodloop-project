import { useReveal } from "../hooks/useReveal";

/**
 * Wraps cards or sections so they smoothly glide in one after another on scroll.
 */
export default function RevealCard({ children, delay = 0, className = "" }) {
  const [ref, visible] = useReveal(0.08);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`${visible ? "reveal-visible" : "reveal-hidden"} ${className}`}
    >
      {children}
    </div>
  );
}
