import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Compass,
  MapPin,
  Truck,
} from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import { categoryLabel, formatDateTime, formatQty, timeUntil, unitLabel } from "../../utils/formatters";

export default function NGODashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get("/ngos/dashboard/")
      .then((res) => setData(res.data))
      .catch((err) => showToast(extractErrorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading NGO dashboard..." />;
  if (!data) return null;

  const { stats, nearby_donations, recent_requests, profile_complete } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {data.organization_name || "NGO Dashboard"}
          </h1>
          <p className="text-sm text-slate-500">
            Discover nearby surplus food and manage pickups across your service area.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/ngo/map" className="btn-secondary">
            <MapPin className="h-4 w-4" /> Nearby Map
          </Link>
          <Link to="/ngo/explore" className="btn-primary">
            <Compass className="h-4 w-4" /> Explore Food
          </Link>
        </div>
      </div>

      {!profile_complete && (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>Set your NGO location and service radius to enable nearby food matching.</span>
          </div>
          <Link to="/ngo/profile" className="btn-secondary shrink-0 px-3 py-1.5 text-xs">
            Complete Profile
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Nearby Available" value={stats.nearby_available} subtitle={`Within ${data.service_radius_km || 25} km`} icon={MapPin} accent="brand" />
        <StatCard title="Pending Requests" value={stats.pending_requests} subtitle={`${stats.total_requests} total sent`} icon={ClipboardList} accent="amber" />
        <StatCard title="Approved / Active Pickups" value={stats.approved_pickups + stats.picked_up} subtitle={`${stats.picked_up} currently picked up`} icon={Truck} accent="sky" />
        <StatCard title="Units Rescued" value={Math.round(stats.meals_received)} subtitle={`${stats.completed_pickups} completed deliveries`} icon={CheckCircle2} accent="brand" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Nearest Available Donations</h2>
            <Link to="/ngo/explore" className="text-xs font-semibold text-brand-600 hover:underline">
              Explore all →
            </Link>
          </div>
          {nearby_donations.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No nearby donations right now.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {nearby_donations.map((d) => (
                <Link
                  key={d.id}
                  to={`/ngo/donations/${d.id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50/70 -mx-2 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.food_name}</p>
                    <p className="text-xs text-slate-500">
                      {d.restaurant_name} • {categoryLabel(d.category)} • {formatQty(d.available_quantity)} {unitLabel(d.unit)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-bold text-brand-700">{d.distance_km} km</p>
                    <p className="text-[11px] text-amber-600">{timeUntil(d.expiry_time)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Requests</h2>
            <Link to="/ngo/requests" className="text-xs font-semibold text-brand-600 hover:underline">
              View all →
            </Link>
          </div>
          {recent_requests.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">You haven&apos;t requested any donations yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_requests.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{r.donation_name}</p>
                    <p className="text-xs text-slate-500">
                      {formatQty(r.requested_quantity)} {unitLabel(r.donation_unit)} • {formatDateTime(r.intended_pickup_time)}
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
