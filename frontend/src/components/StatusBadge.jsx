const STATUS_STYLES = {
  AVAILABLE: "bg-lime/40 text-deep ring-forest/20 dark:bg-lime/20 dark:text-lime dark:ring-lime/35",
  REQUESTED: "bg-amber-100/80 text-earth ring-earth/25 dark:bg-earth/25 dark:text-amber-200 dark:ring-earth/40",
  APPROVED: "bg-sage/35 text-deep ring-forest/25 dark:bg-sage/20 dark:text-sage dark:ring-sage/35",
  PICKED_UP: "bg-brand-100 text-forest ring-forest/25 dark:bg-brand-500/25 dark:text-lime dark:ring-sage/30",
  COMPLETED: "bg-forest text-cream ring-forest dark:bg-lime dark:text-deep dark:ring-lime",
  REJECTED: "bg-rose-100/80 text-rose-800 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/30",
  CANCELLED: "bg-slate-200/70 text-slate-600 ring-slate-300 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-600/40",
  EXPIRED: "bg-earth/15 text-earth ring-earth/30 dark:bg-earth/25 dark:text-amber-200 dark:ring-earth/40",
};

const LABELS = {
  AVAILABLE: "Available",
  REQUESTED: "Requested",
  APPROVED: "Approved",
  PICKED_UP: "Picked Up",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.CANCELLED;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${style}`}
    >
      {LABELS[status] || status}
    </span>
  );
}
