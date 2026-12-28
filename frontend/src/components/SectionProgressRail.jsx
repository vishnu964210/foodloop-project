import { useEffect, useState } from "react";

/**
 * Floating side rail displaying scroll progress across homepage sections.
 * Highlights the active section in view and allows smooth click-to-scroll.
 */
export default function SectionProgressRail({ sections = [] }) {
  const [activeId, setActiveId] = useState(sections[0]?.id || "");

  useEffect(() => {
    if (!sections.length) return;
    const observers = [];

    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) setActiveId(id);
        },
        { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, [sections]);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Section progress"
      className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {sections.map(({ id, label }) => {
        const active = activeId === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => scrollTo(id)}
            className="group flex items-center gap-2.5 focus-visible:outline-none"
            aria-label={`Jump to ${label}`}
          >
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur transition-all duration-300 ${
                active
                  ? "translate-x-0 bg-forest text-cream opacity-100 shadow dark:bg-lime dark:text-deep"
                  : "translate-x-2 bg-warm/85 text-deep opacity-0 shadow-sm group-hover:translate-x-0 group-hover:opacity-100 dark:bg-deep/85 dark:text-cream"
              }`}
            >
              {label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                active
                  ? "h-6 w-2 bg-forest shadow-[0_0_10px_rgba(35,77,60,0.45)] dark:bg-lime dark:shadow-[0_0_10px_rgba(200,230,160,0.55)]"
                  : "h-2 w-2 bg-forest/30 group-hover:bg-forest/70 dark:bg-sage/40 dark:group-hover:bg-lime/80"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
