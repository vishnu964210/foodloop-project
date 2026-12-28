import { useEffect, useState } from "react";
import { Package, Search, Trash2, XCircle } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import { CATEGORIES, categoryLabel, formatDateTime, formatQty, unitLabel } from "../../utils/formatters";

export default function AdminDonationsPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [category, setCategory] = useState("");
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (category) params.category = category;
      const { data } = await api.get("/admin/donations/", { params });
      setDonations(data.results || data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, category]);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this donation listing?")) return;
    try {
      await api.post(`/donations/${id}/cancel/`, { reason: "Cancelled by administrator." });
      showToast("Donation cancelled.");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Permanently delete this donation listing?")) return;
    try {
      await api.delete(`/donations/${id}/`);
      showToast("Donation deleted.");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Donation Management</h1>
        <p className="text-sm text-slate-500">Monitor, moderate, and audit all donations across FoodLoop.</p>
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            className="input-field pl-9"
            placeholder="Search food or restaurant..."
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field">
          <option value="">All Statuses</option>
          <option value="AVAILABLE">Available</option>
          <option value="REQUESTED">Requested</option>
          <option value="APPROVED">Approved</option>
          <option value="PICKED_UP">Picked Up</option>
          <option value="COMPLETED">Completed</option>
          <option value="EXPIRED">Expired</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : donations.length === 0 ? (
        <EmptyState icon={Package} title="No donations found" description="Try adjusting your filters." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Food Listing</th>
                <th className="px-5 py-3.5">Restaurant</th>
                <th className="px-5 py-3.5">Quantity</th>
                <th className="px-5 py-3.5">Expires</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{d.food_name}</p>
                    <p className="text-xs text-slate-500">{categoryLabel(d.category)}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{d.restaurant_name}</td>
                  <td className="px-5 py-3.5 text-slate-700">
                    {formatQty(d.available_quantity)}/{formatQty(d.total_quantity)} {unitLabel(d.unit)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatDateTime(d.expiry_time)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={d.status} /></td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      {!["COMPLETED", "PICKED_UP", "CANCELLED", "EXPIRED"].includes(d.status) && (
                        <button
                          onClick={() => handleCancel(d.id)}
                          title="Cancel donation"
                          className="btn-secondary p-1.5 text-amber-600"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(d.id)}
                        title="Delete donation"
                        className="btn-secondary p-1.5 text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
