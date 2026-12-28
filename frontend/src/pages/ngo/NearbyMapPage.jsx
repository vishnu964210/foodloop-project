import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import DonationMap from "../../components/DonationMap";
import LoadingSpinner from "../../components/LoadingSpinner";
import { CATEGORIES, formatQty, timeUntil, unitLabel } from "../../utils/formatters";

export default function NearbyMapPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const profile = user?.ngo_profile;

  const [radius, setRadius] = useState(profile?.service_radius_km || 25);
  const [category, setCategory] = useState("");
  const [data, setData] = useState({
    center: {
      lat: Number(profile?.latitude || 12.9716),
      lng: Number(profile?.longitude || 77.5946),
    },
    results: [],
  });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = {
        lat: profile?.latitude || 12.9716,
        lng: profile?.longitude || 77.5946,
        radius,
      };
      if (category) params.category = category;
      const res = await api.get("/donations/nearby/", { params });
      setData(res.data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [radius, category]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nearby Donations Map</h1>
          <p className="text-sm text-slate-500">
            Free OpenStreetMap view powered by Leaflet & Haversine proximity search.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field w-auto"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <select
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="input-field w-auto"
          >
            <option value={5}>5 km radius</option>
            <option value={10}>10 km radius</option>
            <option value={25}>25 km radius</option>
            <option value={50}>50 km radius</option>
            <option value={100}>100 km radius</option>
          </select>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DonationMap
            center={[data.center.lat, data.center.lng]}
            zoom={radius <= 10 ? 13 : radius <= 30 ? 12 : 10}
            donations={data.results}
            radiusKm={radius}
            showCenterMarker
            centerLabel={profile?.organization_name || "Your NGO"}
            height="540px"
          />
        </div>

        <div className="card flex max-h-[540px] flex-col overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900">
              {loading ? "Searching..." : `${data.results.length} Donation${data.results.length === 1 ? "" : "s"} Nearby`}
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <LoadingSpinner compact label="" />
            ) : data.results.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                No available donations within {radius} km.
              </p>
            ) : (
              data.results.map((d) => (
                <Link
                  key={d.id}
                  to={`/ngo/donations/${d.id}`}
                  className="block p-4 hover:bg-brand-50/40 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{d.food_name}</h3>
                    <span className="shrink-0 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-800">
                      {d.distance_km} km
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{d.restaurant_name}</p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-brand-700">
                      {formatQty(d.available_quantity)} {unitLabel(d.unit)} left
                    </span>
                    <span className="text-amber-600">{timeUntil(d.expiry_time)}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400 truncate">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {d.pickup_address}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
