import { useEffect, useState } from "react";
import { History } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import { categoryLabel, formatDateTime, formatQty, unitLabel } from "../../utils/formatters";

export default function RestaurantHistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get("/donations/", { params: { history: "true" } })
      .then(({ data }) => setItems(data.results || data))
      .catch((err) => showToast(extractErrorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Donation History</h1>
        <p className="text-sm text-slate-500">Completed, expired, rejected, and cancelled donations.</p>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title="No past donations yet"
          description="Once donations complete or expire, they will be archived here."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Food Item</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Quantity</th>
                <th className="px-5 py-3.5">Weight Saved</th>
                <th className="px-5 py-3.5">Expiry</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{d.food_name}</td>
                  <td className="px-5 py-3.5 text-slate-600">{categoryLabel(d.category)}</td>
                  <td className="px-5 py-3.5 text-slate-700">{formatQty(d.total_quantity)} {unitLabel(d.unit)}</td>
                  <td className="px-5 py-3.5 text-slate-700">{Number(d.estimated_weight_kg).toFixed(1)} kg</td>
                  <td className="px-5 py-3.5 text-slate-500">{formatDateTime(d.expiry_time)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={d.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
