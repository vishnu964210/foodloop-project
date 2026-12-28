import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Compass, MapPin, Package, Search } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import StatusBadge from "../../components/StatusBadge";
import { CATEGORIES, categoryLabel, formatQty, timeUntil, unitLabel } from "../../utils/formatters";

export default function ExploreDonationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [radius, setRadius] = useState(String(user?.ngo_profile?.service_radius_km || 50));

  const load = async () => {
    setLoading(true);
    try {
      const params = { radius };
      if (search) params.search = search;
      if (category) params.category = category;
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
  }, [category, radius]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Explore Available Donations</h1>
          <p className="text-sm text-slate-500">Sorted by nearest distance from your NGO location using Haversine matching.</p>
        </div>
        <Link to="/ngo/map" className="btn-secondary">
          <MapPin className="h-4 w-4" /> View on Map
        </Link>
      </div>

      {/* Filters */}
      <div className="card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            className="input-field pl-9"
            placeholder="Search food, restaurant, or address..."
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select value={radius} onChange={(e) => setRadius(e.target.value)} className="input-field">
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
            <option value="25">Within 25 km</option>
            <option value="50">Within 50 km</option>
            <option value="100">Within 100 km</option>
            <option value="all">Any Distance</option>
          </select>
          <button onClick={load} className="btn-primary px-4">Go</button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : donations.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No donations match your filters"
          description="Try expanding your search radius or clearing the category filter."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {donations.map((d) => (
            <Link
              key={d.id}
              to={`/ngo/donations/${d.id}`}
              className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
            >
              {d.image_url ? (
                <img src={d.image_url} alt={d.food_name} className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-36 items-center justify-center bg-gradient-to-br from-brand-50 to-emerald-100/70 text-brand-500">
                  <Package className="h-10 w-10" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                    {categoryLabel(d.category)}
                  </span>
                  <StatusBadge status={d.status} />
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900 group-hover:text-brand-700">
                  {d.food_name}
                </h3>
                <p className="text-xs font-medium text-slate-500">{d.restaurant_name}</p>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <p className="font-semibold text-brand-700">
                    {formatQty(d.available_quantity)} {unitLabel(d.unit)} available
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{d.pickup_address}</span>
                    {d.distance_km != null && (
                      <span className="ml-auto shrink-0 font-bold text-slate-800">{d.distance_km} km</span>
                    )}
                  </p>
                  <p className="flex items-center gap-1.5 text-amber-700">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    {timeUntil(d.expiry_time)}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-semibold text-brand-600">
                  View Details & Request →
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
