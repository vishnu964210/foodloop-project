import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock, MapPin, Package, Phone, Send, Store } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import StatusBadge from "../../components/StatusBadge";
import DonationMap from "../../components/DonationMap";
import {
  categoryLabel,
  formatDateTime,
  formatQty,
  timeUntil,
  toLocalDateTimeInput,
  unitLabel,
} from "../../utils/formatters";

export default function DonationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [donation, setDonation] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [qty, setQty] = useState("");
  const [pickupTime, setPickupTime] = useState(
    toLocalDateTimeInput(new Date(Date.now() + 2 * 3600000))
  );
  const [notes, setNotes] = useState("");

  useEffect(() => {
    Promise.all([api.get(`/donations/${id}/`), api.get(`/donations/${id}/history/`)])
      .then(([dRes, hRes]) => {
        setDonation(dRes.data);
        setHistory(hRes.data.results || hRes.data);
        setQty(String(Math.min(10, Number(dRes.data.available_quantity))));
      })
      .catch((err) => {
        showToast(extractErrorMessage(err), "error");
        navigate("/ngo/explore");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleRequest = async (e) => {
    e.preventDefault();
    const numQty = Number(qty);
    if (numQty <= 0 || numQty > Number(donation.available_quantity)) {
      showToast(
        `Please enter a quantity between 0.01 and ${donation.available_quantity}.`,
        "error"
      );
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/donations/requests/", {
        donation: donation.id,
        requested_quantity: qty,
        intended_pickup_time: new Date(pickupTime).toISOString(),
        notes,
      });
      showToast("Food donation request sent to the restaurant!");
      navigate("/ngo/requests");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!donation) return null;

  const canRequest =
    !donation.is_expired &&
    Number(donation.available_quantity) > 0 &&
    ["AVAILABLE", "REQUESTED", "APPROVED"].includes(donation.status);

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="btn-secondary px-3 py-1.5 text-xs">
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: details & map */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card overflow-hidden">
            {donation.image_url ? (
              <img src={donation.image_url} alt={donation.food_name} className="h-64 w-full object-cover" />
            ) : (
              <div className="flex h-44 items-center justify-center bg-gradient-to-br from-brand-50 to-emerald-100/70 text-brand-500">
                <Package className="h-14 w-14" />
              </div>
            )}
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                    {categoryLabel(donation.category)}
                  </span>
                  <h1 className="mt-2 text-2xl font-bold text-slate-900">{donation.food_name}</h1>
                </div>
                <StatusBadge status={donation.status} />
              </div>

              {donation.description && (
                <p className="text-sm leading-relaxed text-slate-600">{donation.description}</p>
              )}

              <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Remaining Available</p>
                  <p className="mt-0.5 text-lg font-bold text-brand-700">
                    {formatQty(donation.available_quantity)} / {formatQty(donation.total_quantity)} {unitLabel(donation.unit)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Expiry Countdown</p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-bold text-amber-700">
                    <Clock className="h-4 w-4" />
                    {timeUntil(donation.expiry_time)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Prepared At</p>
                  <p className="mt-0.5 font-medium text-slate-800">{formatDateTime(donation.preparation_time)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Pickup Window</p>
                  <p className="mt-0.5 font-medium text-slate-800">
                    {formatDateTime(donation.pickup_start_time)} – {formatDateTime(donation.pickup_end_time)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-sm text-slate-600">
                <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Store className="h-4 w-4 text-brand-600" /> {donation.restaurant_name}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-slate-400" /> {donation.restaurant_phone}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" /> {donation.pickup_address}
                  {donation.distance_km != null && (
                    <span className="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                      {donation.distance_km} km away
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Pickup Location Map</h2>
            <DonationMap
              center={[Number(donation.latitude), Number(donation.longitude)]}
              zoom={14}
              height="300px"
              donations={[donation]}
            />
          </div>

          {history.length > 0 && (
            <div className="card p-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Status Timeline</h2>
              <div className="space-y-3">
                {history.map((h) => (
                  <div key={h.id} className="flex items-start justify-between gap-3 border-l-2 border-brand-200 pl-3.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {h.from_status ? `${h.from_status} → ` : ""}
                        {h.to_status}
                      </p>
                      <p className="text-slate-600">{h.note}</p>
                    </div>
                    <span className="shrink-0 text-slate-400">{formatDateTime(h.created_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Request form */}
        <div className="card h-fit p-6 space-y-4 sticky top-24">
          <h2 className="text-lg font-bold text-slate-900">Request This Donation</h2>
          {canRequest ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="label">
                  Quantity Needed (max {formatQty(donation.available_quantity)} {unitLabel(donation.unit)})
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={donation.available_quantity}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">Intended Pickup Time</label>
                <input
                  required
                  type="datetime-local"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label">Notes for Restaurant (Optional)</label>
                <textarea
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field"
                  placeholder="Vehicle details, volunteer name, insulated containers..."
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : "Submit Pickup Request"}
              </button>
            </form>
          ) : (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800 border border-amber-200">
              This donation is no longer available for new requests ({donation.status}).
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
