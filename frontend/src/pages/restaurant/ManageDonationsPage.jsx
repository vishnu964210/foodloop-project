import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit2, Package, PlusCircle, Search, Trash2, XCircle } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import { categoryLabel, formatDateTime, formatQty, unitLabel } from "../../utils/formatters";

export default function ManageDonationsPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get("/donations/", { params });
      setDonations(data.results || data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this donation listing permanently?")) return;
    try {
      await api.delete(`/donations/${id}/`);
      showToast("Donation deleted.");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this donation? Active requests will be notified.")) return;
    try {
      await api.post(`/donations/${id}/cancel/`, { reason: "Cancelled by restaurant." });
      showToast("Donation cancelled.");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Donations</h1>
          <p className="text-sm text-slate-500">Edit, cancel, or review your published food listings.</p>
        </div>
        <Link to="/restaurant/create-donation" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          New Donation
        </Link>
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            className="input-field pl-9"
            placeholder="Search by food name..."
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All Statuses</option>
          <option value="AVAILABLE">Available</option>
          <option value="REQUESTED">Requested</option>
          <option value="APPROVED">Approved</option>
          <option value="PICKED_UP">Picked Up</option>
          <option value="COMPLETED">Completed</option>
          <option value="EXPIRED">Expired</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <button onClick={load} className="btn-secondary">Search</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : donations.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No donations found"
          description="Publish your first surplus food listing to connect with nearby NGOs."
          action={
            <Link to="/restaurant/create-donation" className="btn-primary">
              Publish Donation
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {donations.map((d) => {
            const canEdit = !["COMPLETED", "EXPIRED", "CANCELLED"].includes(d.status);
            return (
              <div key={d.id} className="card flex flex-col overflow-hidden">
                {d.image_url ? (
                  <img src={d.image_url} alt={d.food_name} className="h-40 w-full object-cover" />
                ) : (
                  <div className="flex h-32 items-center justify-center bg-gradient-to-br from-brand-50 to-emerald-100/70 text-brand-500">
                    <Package className="h-10 w-10" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{d.food_name}</h3>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-brand-700">
                    {categoryLabel(d.category)}
                  </p>
                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <p>
                      <span className="font-semibold">Available:</span>{" "}
                      {formatQty(d.available_quantity)} / {formatQty(d.total_quantity)} {unitLabel(d.unit)}
                    </p>
                    <p>
                      <span className="font-semibold">Expires:</span> {formatDateTime(d.expiry_time)}
                    </p>
                    <p>
                      <span className="font-semibold">Pending Requests:</span> {d.pending_requests_count}
                    </p>
                  </div>

                  {canEdit && (
                    <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                      <Link
                        to={`/restaurant/donations/${d.id}/edit`}
                        className="btn-secondary flex-1 px-2.5 py-1.5 text-xs"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </Link>
                      <button
                        onClick={() => handleCancel(d.id)}
                        className="btn-secondary px-2.5 py-1.5 text-xs text-amber-700 hover:bg-amber-50"
                        title="Cancel listing"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(d.id)}
                        className="btn-secondary px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                        title="Delete listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
