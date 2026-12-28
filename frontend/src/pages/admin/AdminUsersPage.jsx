import { useEffect, useState } from "react";
import { Search, ShieldCheck, Trash2, UserX, UserCheck } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import { formatDate } from "../../utils/formatters";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (role) params.role = role;
      const { data } = await api.get("/admin/users/", { params });
      setUsers(data.results || data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [role]);

  const toggleActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}/`, { is_active: !u.is_active });
      showToast(`User ${u.is_active ? "deactivated" : "activated"}.`);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const toggleVerified = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}/`, { is_verified: !u.is_verified });
      showToast(`Verification updated for ${u.email}.`);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete user ${u.email}? This action cannot be undone.`)) return;
    try {
      await api.delete(`/admin/users/${u.id}/`);
      showToast("User removed.");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
        <p className="text-sm text-slate-500">Verify, activate, deactivate, or manage FoodLoop accounts.</p>
      </div>

      <div className="card flex flex-wrap gap-3 p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            className="input-field pl-9"
            placeholder="Search by name, email, phone..."
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field w-auto">
          <option value="">All Roles</option>
          <option value="RESTAURANT">Restaurants</option>
          <option value="NGO">NGOs</option>
          <option value="ADMIN">Admins</option>
        </select>
        <button onClick={load} className="btn-primary">Search</button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Organization</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{u.full_name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{u.organization_name || "—"}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {u.is_active ? "Active" : "Suspended"}
                      </span>
                      {u.is_verified && (
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                          Verified
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => toggleVerified(u)}
                        title={u.is_verified ? "Unverify" : "Verify"}
                        className="btn-secondary p-1.5 text-sky-600"
                      >
                        <ShieldCheck className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toggleActive(u)}
                        title={u.is_active ? "Suspend" : "Activate"}
                        className="btn-secondary p-1.5"
                      >
                        {u.is_active ? <UserX className="h-4 w-4 text-amber-600" /> : <UserCheck className="h-4 w-4 text-brand-600" />}
                      </button>
                      {u.role !== "ADMIN" && (
                        <button
                          onClick={() => deleteUser(u)}
                          title="Delete"
                          className="btn-secondary p-1.5 text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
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
