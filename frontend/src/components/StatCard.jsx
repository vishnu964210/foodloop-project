import AnimatedCounter from "./AnimatedCounter";

export default function StatCard({ title, value, subtitle, icon: Icon, accent = "brand", delay = 0 }) {
  const accentMap = {
    brand: "bg-sage/25 text-forest ring-sage/50 dark:bg-lime/15 dark:text-lime dark:ring-lime/30",
    amber: "bg-earth/15 text-earth ring-earth/30 dark:bg-earth/25 dark:text-amber-200 dark:ring-earth/40",
    sky: "bg-brand-100 text-deep ring-sage/50 dark:bg-sage/15 dark:text-sage dark:ring-sage/30",
    indigo: "bg-forest/10 text-forest ring-forest/20 dark:bg-sage/20 dark:text-lime dark:ring-sage/30",
    rose: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/30",
  };

  const renderValue = () => {
    if (typeof value === "number") {
      return <AnimatedCounter value={value} decimals={Number.isInteger(value) ? 0 : 1} />;
    }
    if (typeof value === "string") {
      const match = value.match(/^([\d,]+(?:\.\d+)?)\s*(.*)$/);
      if (match) {
        const rawNum = parseFloat(match[1].replace(/,/g, ""));
        const dec = match[1].includes(".") ? match[1].split(".")[1].length : 0;
        const suffix = match[2] ? ` ${match[2]}` : "";
        return <AnimatedCounter value={rawNum} decimals={dec} suffix={suffix} />;
      }
    }
    return value;
  };

  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className="card shine-card group animate-fade-up p-5 hover:-translate-y-1"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-deep dark:text-warm">
            {renderValue()}
          </p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`rounded-2xl p-2.5 ring-1 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${
              accentMap[accent] || accentMap.brand
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
