import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Save, Upload, ArrowLeft } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import DonationMap from "../../components/DonationMap";
import LoadingSpinner from "../../components/LoadingSpinner";
import { CATEGORIES, UNITS, toLocalDateTimeInput } from "../../utils/formatters";

export default function CreateDonationPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const profile = user?.restaurant_profile;
  const now = new Date();
  const plusHours = (h) => new Date(now.getTime() + h * 3600000);

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const [form, setForm] = useState({
    food_name: "",
    category: "COOKED_MEALS",
    description: "",
    total_quantity: "20",
    unit: "MEALS",
    estimated_weight_kg: "",
    preparation_time: toLocalDateTimeInput(now),
    expiry_time: toLocalDateTimeInput(plusHours(6)),
    pickup_start_time: toLocalDateTimeInput(now),
    pickup_end_time: toLocalDateTimeInput(plusHours(5)),
    pickup_address: profile?.address || "",
    latitude: profile?.latitude || "12.971600",
    longitude: profile?.longitude || "77.594600",
  });

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/donations/${id}/`)
      .then(({ data }) => {
        setForm({
          food_name: data.food_name,
          category: data.category,
          description: data.description || "",
          total_quantity: data.total_quantity,
          unit: data.unit,
          estimated_weight_kg: data.estimated_weight_kg || "",
          preparation_time: toLocalDateTimeInput(new Date(data.preparation_time)),
          expiry_time: toLocalDateTimeInput(new Date(data.expiry_time)),
          pickup_start_time: toLocalDateTimeInput(new Date(data.pickup_start_time)),
          pickup_end_time: toLocalDateTimeInput(new Date(data.pickup_end_time)),
          pickup_address: data.pickup_address,
          latitude: data.latitude,
          longitude: data.longitude,
        });
        if (data.image_url) setImagePreview(data.image_url);
      })
      .catch((err) => {
        showToast(extractErrorMessage(err), "error");
        navigate("/restaurant/donations");
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Image must be 5 MB or smaller.", "error");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("food_name", form.food_name);
      fd.append("category", form.category);
      fd.append("description", form.description);
      fd.append("total_quantity", form.total_quantity);
      fd.append("unit", form.unit);
      if (form.estimated_weight_kg) fd.append("estimated_weight_kg", form.estimated_weight_kg);
      fd.append("preparation_time", new Date(form.preparation_time).toISOString());
      fd.append("expiry_time", new Date(form.expiry_time).toISOString());
      fd.append("pickup_start_time", new Date(form.pickup_start_time).toISOString());
      fd.append("pickup_end_time", new Date(form.pickup_end_time).toISOString());
      fd.append("pickup_address", form.pickup_address);
      fd.append("latitude", Number(form.latitude).toFixed(6));
      fd.append("longitude", Number(form.longitude).toFixed(6));
      if (imageFile) fd.append("image", imageFile);

      const headers = { "Content-Type": "multipart/form-data" };
      if (isEdit) {
        await api.patch(`/donations/${id}/`, fd, { headers });
        showToast("Donation updated successfully!");
      } else {
        await api.post("/donations/", fd, { headers });
        showToast("Food donation published!");
      }
      navigate("/restaurant/donations");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary p-2">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEdit ? "Edit Food Donation" : "Publish Food Donation"}
          </h1>
          <p className="text-sm text-slate-500">Provide clear food details and pickup timing so NGOs can respond fast.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Food Name</label>
            <input
              required
              value={form.food_name}
              onChange={(e) => setForm({ ...form, food_name: e.target.value })}
              className="input-field"
              placeholder="e.g., Fresh Vegetable Biryani Trays"
            />
          </div>
          <div>
            <label className="label">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Quantity</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                value={form.total_quantity}
                onChange={(e) => setForm({ ...form, total_quantity: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="input-field"
              >
                {UNITS.map((u) => (
                  <option key={u.value} value={u.value}>{u.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="label">Description & Packaging Notes</label>
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
              placeholder="Allergens, container type, storage instructions..."
            />
          </div>

          <div>
            <label className="label">Preparation Time</label>
            <input
              required
              type="datetime-local"
              value={form.preparation_time}
              onChange={(e) => setForm({ ...form, preparation_time: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label">Expiry / Best-Before Time</label>
            <input
              required
              type="datetime-local"
              value={form.expiry_time}
              onChange={(e) => setForm({ ...form, expiry_time: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label">Pickup Window Start</label>
            <input
              required
              type="datetime-local"
              value={form.pickup_start_time}
              onChange={(e) => setForm({ ...form, pickup_start_time: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label">Pickup Window End</label>
            <input
              required
              type="datetime-local"
              value={form.pickup_end_time}
              onChange={(e) => setForm({ ...form, pickup_end_time: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Estimated Weight in kg (Optional)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.estimated_weight_kg}
              onChange={(e) => setForm({ ...form, estimated_weight_kg: e.target.value })}
              className="input-field"
              placeholder="Auto-calculated if left blank"
            />
          </div>

          <div>
            <label className="label">Food Photo (Optional, max 5 MB)</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-600 hover:border-brand-400 hover:bg-brand-50/40">
              <Upload className="h-4 w-4 text-brand-600" />
              <span>{imageFile ? imageFile.name : "Upload JPG / PNG / WebP"}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleImageChange} />
            </label>
          </div>
        </div>

        {imagePreview && (
          <img src={imagePreview} alt="Food preview" className="h-44 w-full rounded-xl object-cover border border-slate-200" />
        )}

        <div className="space-y-3 border-t border-slate-100 pt-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="label">Pickup Address</label>
              <input
                required
                value={form.pickup_address}
                onChange={(e) => setForm({ ...form, pickup_address: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Latitude</label>
              <input
                required
                type="number"
                step="0.000001"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Longitude</label>
              <input
                required
                type="number"
                step="0.000001"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <DonationMap
            center={[Number(form.latitude), Number(form.longitude)]}
            zoom={13}
            height="240px"
            selectable
            selectedPos={{ lat: form.latitude, lng: form.longitude }}
            onSelectLocation={(lat, lng) =>
              setForm({ ...form, latitude: lat.toFixed(6), longitude: lng.toFixed(6) })
            }
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate("/restaurant/donations")} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {submitting ? "Saving..." : isEdit ? "Update Donation" : "Publish Donation"}
          </button>
        </div>
      </form>
    </div>
  );
}
