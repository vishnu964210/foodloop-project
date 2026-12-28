import { useEffect, useState } from "react";
import { Save, MapPin, Lock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import api, { extractErrorMessage } from "../../services/api";
import DonationMap from "../../components/DonationMap";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const isRestaurant = user?.role === "RESTAURANT";
  const isNGO = user?.role === "NGO";

  const [accountForm, setAccountForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
  });

  const existing = isRestaurant ? user?.restaurant_profile : isNGO ? user?.ngo_profile : null;

  const [orgForm, setOrgForm] = useState({
    name: existing?.name || "",
    organization_name: existing?.organization_name || "",
    description: existing?.description || "",
    address: existing?.address || "",
    city: existing?.city || "",
    phone: existing?.phone || user?.phone || "",
    license_number: existing?.license_number || "",
    registration_number: existing?.registration_number || "",
    service_radius_km: existing?.service_radius_km || 25,
    latitude: existing?.latitude || "12.971600",
    longitude: existing?.longitude || "77.594600",
  });

  const [pwForm, setPwForm] = useState({ old_password: "", new_password: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAccountForm({ full_name: user?.full_name || "", phone: user?.phone || "" });
    const prof = isRestaurant ? user?.restaurant_profile : isNGO ? user?.ngo_profile : null;
    if (prof) {
      setOrgForm({
        name: prof.name || "",
        organization_name: prof.organization_name || "",
        description: prof.description || "",
        address: prof.address || "",
        city: prof.city || "",
        phone: prof.phone || "",
        license_number: prof.license_number || "",
        registration_number: prof.registration_number || "",
        service_radius_km: prof.service_radius_km || 25,
        latitude: prof.latitude || "12.971600",
        longitude: prof.longitude || "77.594600",
      });
    }
  }, [user, isRestaurant, isNGO]);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch("/auth/me/", accountForm);
      await refreshUser();
      showToast("Account details updated.");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint = isRestaurant ? "/restaurants/profile/" : "/ngos/profile/";
      const payload = isRestaurant
        ? {
            name: orgForm.name,
            description: orgForm.description,
            address: orgForm.address,
            city: orgForm.city,
            phone: orgForm.phone,
            license_number: orgForm.license_number,
            latitude: Number(orgForm.latitude).toFixed(6),
            longitude: Number(orgForm.longitude).toFixed(6),
          }
        : {
            organization_name: orgForm.organization_name,
            description: orgForm.description,
            address: orgForm.address,
            city: orgForm.city,
            phone: orgForm.phone,
            registration_number: orgForm.registration_number,
            service_radius_km: Number(orgForm.service_radius_km),
            latitude: Number(orgForm.latitude).toFixed(6),
            longitude: Number(orgForm.longitude).toFixed(6),
          };
      await api.patch(endpoint, payload);
      await refreshUser();
      showToast(`${isRestaurant ? "Restaurant" : "NGO"} profile saved!`);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/auth/change-password/", pwForm);
      setPwForm({ old_password: "", new_password: "" });
      showToast("Password changed successfully.");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile & Location Settings</h1>
        <p className="text-sm text-slate-500">Keep your contact info and coordinates accurate for food matching.</p>
      </div>

      {/* Account info */}
      <form onSubmit={handleSaveAccount} className="card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Account Information</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Email</label>
            <input value={user?.email || ""} disabled className="input-field bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label className="label">Full Name</label>
            <input
              value={accountForm.full_name}
              onChange={(e) => setAccountForm({ ...accountForm, full_name: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label">Phone</label>
            <input
              value={accountForm.phone}
              onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          Save Account
        </button>
      </form>

      {/* Organization profile */}
      {(isRestaurant || isNGO) && (
        <form onSubmit={handleSaveOrg} className="card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {isRestaurant ? "Restaurant Details" : "NGO Details"}
            </h2>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-brand-600" />
              Click the map to set coordinates
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">{isRestaurant ? "Restaurant Name" : "Organization Name"}</label>
              <input
                value={isRestaurant ? orgForm.name : orgForm.organization_name}
                onChange={(e) =>
                  setOrgForm({
                    ...orgForm,
                    [isRestaurant ? "name" : "organization_name"]: e.target.value,
                  })
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label">{isRestaurant ? "Food Safety / License No." : "Registration No."}</label>
              <input
                value={isRestaurant ? orgForm.license_number : orgForm.registration_number}
                onChange={(e) =>
                  setOrgForm({
                    ...orgForm,
                    [isRestaurant ? "license_number" : "registration_number"]: e.target.value,
                  })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Address</label>
              <input
                value={orgForm.address}
                onChange={(e) => setOrgForm({ ...orgForm, address: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                value={orgForm.city}
                onChange={(e) => setOrgForm({ ...orgForm, city: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label">Organization Phone</label>
              <input
                value={orgForm.phone}
                onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })}
                className="input-field"
                required
              />
            </div>
            {isNGO && (
              <div>
                <label className="label">Service Radius (km)</label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={orgForm.service_radius_km}
                  onChange={(e) => setOrgForm({ ...orgForm, service_radius_km: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
            )}
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              rows="2"
              value={orgForm.description}
              onChange={(e) => setOrgForm({ ...orgForm, description: e.target.value })}
              className="input-field"
              placeholder="Briefly describe your organization..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Latitude</label>
              <input
                type="number"
                step="0.000001"
                value={orgForm.latitude}
                onChange={(e) => setOrgForm({ ...orgForm, latitude: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label">Longitude</label>
              <input
                type="number"
                step="0.000001"
                value={orgForm.longitude}
                onChange={(e) => setOrgForm({ ...orgForm, longitude: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>

          <DonationMap
            center={[Number(orgForm.latitude), Number(orgForm.longitude)]}
            zoom={12}
            height="280px"
            selectable
            selectedPos={{ lat: orgForm.latitude, lng: orgForm.longitude }}
            onSelectLocation={(lat, lng) =>
              setOrgForm({ ...orgForm, latitude: lat.toFixed(6), longitude: lng.toFixed(6) })
            }
            radiusKm={isNGO ? Number(orgForm.service_radius_km) : null}
          />

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            Save {isRestaurant ? "Restaurant" : "NGO"} Profile
          </button>
        </form>
      )}

      {/* Password change */}
      <form onSubmit={handlePasswordChange} className="card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-brand-600" />
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              value={pwForm.old_password}
              onChange={(e) => setPwForm({ ...pwForm, old_password: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              minLength={8}
              value={pwForm.new_password}
              onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
              className="input-field"
              required
            />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-secondary">
          Update Password
        </button>
      </form>
    </div>
  );
}
