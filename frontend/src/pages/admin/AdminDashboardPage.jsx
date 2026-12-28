import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  Leaf,
  Package,
  Store,
  Users,
  Wind,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatCard from "../../components/StatCard";
import LoadingSpinner from "../../components/LoadingSpinner";
import { categoryLabel, formatDateTime } from "../../utils/formatters";

const COLORS = ["#059669", "#10b981", "#34d399", "#0ea5e9", "#f59e0b", "#f43f5e", "#64748b"];

export default function AdminDashboardPage({ reportsView = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    api
      .get("/admin/dashboard/")
      .then((res) => setData(res.data))
      .catch((err) => showToast(extractErrorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;
  if (!data) return null;

  const { stats, by_category, by_status, monthly_trend, recent_activity } = data;
  const categoryChart = by_category.map((row) => ({
    name: categoryLabel(row.category),
    value: row.count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {reportsView ? "Reports & Waste Reduction Analytics" : "Admin Dashboard"}
        </h1>
        <p className="text-sm text-slate-500">
          Real-time platform monitoring aggregated directly from the database.
        </p>
      </div>

      {/* Primary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Users" value={stats.total_users} subtitle={`${stats.total_restaurants} restaurants • ${stats.total_ngos} NGOs`} icon={Users} accent="indigo" />
        <StatCard title="Total Donations" value={stats.total_donations} subtitle={`${stats.available_donations} active right now`} icon={Package} accent="brand" />
        <StatCard title="Pending Requests" value={stats.pending_requests} subtitle={`${stats.expired_donations} expired listings`} icon={Clock} accent="amber" />
        <StatCard title="Completed Donations" value={stats.completed_donations} subtitle={`${Math.round(stats.meals_redistributed)} units delivered`} icon={CheckCircle2} accent="sky" />
      </div>

      {/* Waste reduction highlight row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card bg-gradient-to-br from-brand-600 to-emerald-700 p-5 text-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-100">Food Waste Saved</p>
            <Leaf className="h-5 w-5 text-brand-200" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{stats.estimated_kg_saved.toFixed(1)} kg</p>
          <p className="mt-1 text-xs text-brand-100">Across completed food rescues</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">CO₂ Emissions Prevented</p>
            <Wind className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.co2_prevented_kg.toFixed(1)} kg</p>
          <p className="mt-1 text-xs text-slate-500">Estimated at 2.5 kg CO₂e per kg saved</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Partner Network</p>
            <div className="flex gap-1.5 text-brand-600">
              <Store className="h-4 w-4" />
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {stats.total_restaurants + stats.total_ngos}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.total_restaurants} restaurants & {stats.total_ngos} NGOs
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Donations Trend (Last 6 Months)</h2>
          {monthly_trend.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No donation trend data yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" name="Total" fill="#059669" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expired" name="Expired" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Donations by Category</h2>
          {categoryChart.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No category data yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChart}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryChart.map((entry, idx) => (
                      <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Status distribution & activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Status Breakdown</h2>
          <div className="space-y-2.5">
            {by_status.length === 0 ? (
              <p className="text-sm text-slate-500">No donations yet.</p>
            ) : (
              by_status.map((row) => (
                <div key={row.status} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-600">{row.status}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-800">
                    {row.count}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Recent Donation Activity</h2>
          </div>
          {recent_activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No recorded activity yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_activity.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">
                      Donation #{a.donation}: {a.from_status ? `${a.from_status} → ` : ""}
                      {a.to_status}
                    </p>
                    <p className="text-slate-500">{a.note}</p>
                  </div>
                  <span className="shrink-0 text-slate-400">{formatDateTime(a.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
