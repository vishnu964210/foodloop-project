import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Leaf,
  Package,
  PlusCircle,
} from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import { categoryLabel, formatDateTime, formatQty, unitLabel } from "../../utils/formatters";

export default function RestaurantDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get("/restaurants/dashboard/")
      .then((res) => setData(res.data))
      .catch((err) => showToast(extractErrorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading restaurant dashboard..." />;
  if (!data) return null;

  const { stats, recent_donations, recent_requests, profile_complete } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {data.restaurant_name || "Restaurant Dashboard"}
          </h1>
          <p className="text-sm text-slate-500">Monitor surplus food listings, NGO requests, and waste saved.</p>
        </div>
        <Link to="/restaurant/create-donation" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Publish Donation
        </Link>
      </div>

      {!profile_complete && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>Complete your restaurant profile and location coordinates before publishing donations.</span>
          </div>
          <Link to="/restaurant/profile" className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
            Complete Profile
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Active Donations" value={stats.active_donations} subtitle={`${stats.total_donations} total listed`} icon={Package} accent="brand" />
        <StatCard title="Pending Requests" value={stats.pending_requests} subtitle={`${stats.approved_requests} awaiting pickup`} icon={ClipboardList} accent="amber" />
        <StatCard title="Completed Donations" value={stats.completed_donations} subtitle={`${stats.expired_donations} expired`} icon={CheckCircle2} accent="sky" />
        <StatCard title="Food Waste Saved" value={`${stats.estimated_kg_saved.toFixed(1)} kg`} subtitle={`${Math.round(stats.total_meals_donated)} units delivered`} icon={Leaf} accent="brand" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent donations */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Donations</h2>
            <Link to="/restaurant/donations" className="text-xs font-semibold text-brand-600 hover:underline">
              View all →
            </Link>
          </div>
          {recent_donations.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No donations published yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_donations.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.food_name}</p>
                    <p className="text-xs text-slate-500">
                      {categoryLabel(d.category)} • {formatQty(d.available_quantity)}/{formatQty(d.total_quantity)} {unitLabel(d.unit)} left
                    </p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent requests */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Incoming NGO Requests</h2>
            <Link to="/restaurant/requests" className="text-xs font-semibold text-brand-600 hover:underline">
              Manage →
            </Link>
          </div>
          {recent_requests.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No requests received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_requests.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{r.ngo_name}</p>
                    <p className="text-xs text-slate-500">
                      {formatQty(r.requested_quantity)} {unitLabel(r.donation_unit)} of {r.donation_name} • Pickup {formatDateTime(r.intended_pickup_time)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
