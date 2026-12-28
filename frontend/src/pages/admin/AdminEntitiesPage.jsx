import { useEffect, useState } from "react";
import { MapPin, Search } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";

export default function AdminEntitiesPage({ type = "restaurants" }) {
  const isRest = type === "restaurants";
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const endpoint = isRest ? "/admin/restaurants/" : "/admin/ngos/";
      const { data } = await api.get(endpoint, { params: search ? { search } : {} });
      setRows(data.results || data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [type]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {isRest ? "Registered Restaurants" : "Registered NGOs"}
        </h1>
        <p className="text-sm text-slate-500">
          Overview of all {isRest ? "food donor restaurants" : "partner charity organizations"}.
        </p>
      </div>

      <div className="card flex gap-3 p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            className="input-field pl-9"
            placeholder={`Search ${type}...`}
          />
        </div>
        <button onClick={load} className="btn-primary">Search</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : rows.length === 0 ? (
        <EmptyState title={`No ${type} found`} description="Registered accounts will appear here." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Organization</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">{isRest ? "License No." : "Radius"}</th>
                <th className="px-5 py-3.5 text-right">{isRest ? "Donations" : "Requests"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{isRest ? r.name : r.organization_name}</p>
                    <p className="text-xs text-slate-500">{r.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    <p>{isRest ? r.owner_name : r.contact_name}</p>
                    <p className="text-xs text-slate-400">{r.phone}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    <p className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-brand-600" /> {r.city}
                    </p>
                    <p className="text-xs text-slate-400">{r.address}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {isRest ? r.license_number || "—" : `${r.service_radius_km} km`}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-brand-700">
                    {isRest ? r.total_donations : r.total_requests}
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
