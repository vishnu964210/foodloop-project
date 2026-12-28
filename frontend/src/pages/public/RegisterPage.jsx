import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Building2, Store, UserPlus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { extractErrorMessage } from "../../services/api";
import DonationMap from "../../components/DonationMap";

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "RESTAURANT" ? "RESTAURANT" : "NGO";
  const { register, getDashboardPath } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: initialRole,
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
    organization_name: "",
    address: "",
    city: "",
    license_number: "",
    service_radius_km: 25,
    latitude: "12.971600",
    longitude: "77.594600",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        latitude: Number(form.latitude).toFixed(6),
        longitude: Number(form.longitude).toFixed(6),
        service_radius_km: Number(form.service_radius_km),
      };
      const user = await register(payload);
      showToast("Account created! Welcome to FoodLoop.");
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const isRestaurant = form.role === "RESTAURANT";

  return (
    <div className="min-h-[calc(100vh-140px)] px-4 py-12">
      <div className="mx-auto max-w-3xl card animate-fade-up p-6 sm:p-8 shadow-xl">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900">Create your FoodLoop account</h1>
          <p className="mt-1 text-sm text-slate-500">Choose your role and set your pickup/service location</p>
        </div>

        {/* Role Selector */}
        <div className="mb-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setForm({ ...form, role: "RESTAURANT" })}
            className={`flex items-center justify-center gap-2.5 rounded-2xl border-2 p-4 text-sm font-bold transition ${
              isRestaurant
                ? "border-brand-600 bg-brand-50 text-brand-800"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            <Store className="h-5 w-5" />
            Restaurant / Donor
          </button>
          <button
            type="button"
            onClick={() => setForm({ ...form, role: "NGO" })}
            className={`flex items-center justify-center gap-2.5 rounded-2xl border-2 p-4 text-sm font-bold transition ${
              !isRestaurant
                ? "border-brand-600 bg-brand-50 text-brand-800"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            <Building2 className="h-5 w-5" />
            NGO / Charity
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full Name</label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-field"
                placeholder="Contact person name"
              />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
                placeholder="you@example.org"
              />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
                placeholder="+91 98450 00000"
              />
            </div>
            <div>
              <label className="label">{isRestaurant ? "Restaurant Name" : "NGO Organization Name"}</label>
              <input
                required
                value={form.organization_name}
                onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                className="input-field"
                placeholder={isRestaurant ? "Green Bowl Kitchen" : "Hope Community Kitchen"}
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input-field"
                placeholder="Minimum 8 characters"
              />
            </div>
            <div>
              <label className="label">Confirm Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="input-field"
                placeholder="Repeat password"
              />
            </div>
            <div>
              <label className="label">Street Address</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field"
                placeholder="Street, Area"
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-field"
                placeholder="Bengaluru"
              />
            </div>
            <div>
              <label className="label">{isRestaurant ? "License Number (Optional)" : "NGO Registration No. (Optional)"}</label>
              <input
                value={form.license_number}
                onChange={(e) => setForm({ ...form, license_number: e.target.value })}
                className="input-field"
                placeholder="Optional ID"
              />
            </div>
            {!isRestaurant && (
              <div>
                <label className="label">Search Radius (km)</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={form.service_radius_km}
                  onChange={(e) => setForm({ ...form, service_radius_km: e.target.value })}
                  className="input-field"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="label mb-0">Pin Location on Map (click to adjust)</label>
              <span className="text-xs text-slate-500">
                Lat: {Number(form.latitude).toFixed(4)}, Lng: {Number(form.longitude).toFixed(4)}
              </span>
            </div>
            <DonationMap
              center={[Number(form.latitude), Number(form.longitude)]}
              zoom={12}
              height="240px"
              selectable
              selectedPos={{ lat: form.latitude, lng: form.longitude }}
              onSelectLocation={(lat, lng) =>
                setForm({ ...form, latitude: lat.toFixed(6), longitude: lng.toFixed(6) })
              }
              radiusKm={!isRestaurant ? Number(form.service_radius_km) : null}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
