import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, MapPin, Phone, Truck, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import { formatDateTime, formatQty, unitLabel } from "../../utils/formatters";

export default function MyRequestsPage({ mode = "all" }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const { showToast } = useToast();

  const meta = {
    all: {
      title: "My Donation Requests",
      desc: "Track all food requests you have submitted to restaurants.",
      filter: () => true,
    },
    pickups: {
      title: "Pickup Tracking",
      desc: "Confirm pickups and mark deliveries completed for approved donations.",
      filter: (r) => ["APPROVED", "PICKED_UP"].includes(r.status),
    },
    history: {
      title: "Donation History",
      desc: "Archive of completed, rejected, and cancelled donation requests.",
      filter: (r) => ["COMPLETED", "REJECTED", "CANCELLED"].includes(r.status),
    },
  }[mode];

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/donations/requests/");
      const rows = data.results || data;
      setRequests(rows.filter(meta.filter));
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const act = async (id, action, successMsg) => {
    setBusyId(id);
    try {
      await api.post(`/donations/requests/${id}/${action}/`);
      showToast(successMsg);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{meta.title}</h1>
        <p className="text-sm text-slate-500">{meta.desc}</p>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={mode === "pickups" ? Truck : ClipboardList}
          title="No records found"
          description="Explore available surplus donations nearby to submit a new request."
          action={
            <Link to="/ngo/explore" className="btn-primary">
              Explore Donations
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/ngo/donations/${r.donation}`}
                      className="text-base font-bold text-slate-900 hover:text-brand-600"
                    >
                      {r.donation_name}
                    </Link>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-600">
                    <span className="font-semibold text-brand-700">
                      {formatQty(r.requested_quantity)} {unitLabel(r.donation_unit)}
                    </span>{" "}
                    from <span className="font-semibold">{r.restaurant_name}</span>
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {r.pickup_address}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" /> {r.restaurant_phone}
                    </span>
                    <span>Pickup Time: {formatDateTime(r.intended_pickup_time)}</span>
                  </div>
                  {r.picked_up_at && (
                    <p className="text-xs text-indigo-600">Picked up: {formatDateTime(r.picked_up_at)}</p>
                  )}
                  {r.completed_at && (
                    <p className="text-xs text-brand-700">Completed: {formatDateTime(r.completed_at)}</p>
                  )}
                  {r.rejection_reason && (
                    <p className="text-xs text-rose-600">Reason: {r.rejection_reason}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {r.status === "APPROVED" && (
                    <button
                      disabled={busyId === r.id}
                      onClick={() => act(r.id, "pickup", "Pickup confirmed!")}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      <Truck className="h-4 w-4" /> Confirm Pickup
                    </button>
                  )}
                  {r.status === "PICKED_UP" && (
                    <button
                      disabled={busyId === r.id}
                      onClick={() => act(r.id, "complete", "Delivery marked completed!")}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Confirm Delivery
                    </button>
                  )}
                  {["REQUESTED", "APPROVED"].includes(r.status) && (
                    <button
                      disabled={busyId === r.id}
                      onClick={() => {
                        if (window.confirm("Cancel this request?")) {
                          act(r.id, "cancel", "Request cancelled.");
                        }
                      }}
                      className="btn-secondary px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-4 w-4" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
