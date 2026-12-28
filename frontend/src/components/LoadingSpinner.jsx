import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading...", compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 ${compact ? "py-6" : "py-16"}`}>
      <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  );
}
