import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Phone, Truck, XCircle } from "lucide-react";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import StatusBadge from "../../components/StatusBadge";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import Modal from "../../components/Modal";
import { formatDateTime, formatQty, unitLabel } from "../../utils/formatters";

export default function IncomingRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState(null);
  const { showToast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const { data } = await api.get("/donations/requests/", { params });
      setRequests(data.results || data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const act = async (id, action, payload = {}, successMsg) => {
    setBusyId(id);
    try {
      await api.post(`/donations/requests/${id}/${action}/`, payload);
      showToast(successMsg);
      setRejectModal(null);
      setRejectReason("");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Incoming NGO Requests</h1>
          <p className="text-sm text-slate-500">Approve or decline requests and update pickup progress.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All Statuses</option>
          <option value="REQUESTED">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="PICKED_UP">Picked Up</option>
          <option value="COMPLETED">Completed</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No requests yet"
          description="When NGOs request your surplus food listings, they will appear here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-bold text-slate-900">{r.ngo_name}</h3>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-700">
                    Requested{" "}
                    <span className="font-bold text-brand-700">
                      {formatQty(r.requested_quantity)} {unitLabel(r.donation_unit)}
                    </span>{" "}
                    of <span className="font-semibold">{r.donation_name}</span>
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span>Intended Pickup: {formatDateTime(r.intended_pickup_time)}</span>
                    <span>Remaining Available: {formatQty(r.donation_available_quantity)} {unitLabel(r.donation_unit)}</span>
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {r.ngo_phone}
                    </span>
                  </div>
                  {r.notes && (
                    <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span className="font-semibold">NGO note:</span> {r.notes}
                    </p>
                  )}
                  {r.rejection_reason && (
                    <p className="text-xs text-rose-600">Reason: {r.rejection_reason}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {r.status === "REQUESTED" && (
                    <>
                      <button
                        disabled={busyId === r.id}
                        onClick={() => act(r.id, "approve", {}, "Request approved and quantity reserved!")}
                        className="btn-primary px-3.5 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </button>
                      <button
                        disabled={busyId === r.id}
                        onClick={() => setRejectModal(r)}
                        className="btn-danger px-3.5 py-2 text-xs"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </>
                  )}
                  {r.status === "APPROVED" && (
                    <button
                      disabled={busyId === r.id}
                      onClick={() => act(r.id, "pickup", {}, "Pickup confirmed!")}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      <Truck className="h-4 w-4" /> Mark Picked Up
                    </button>
                  )}
                  {r.status === "PICKED_UP" && (
                    <button
                      disabled={busyId === r.id}
                      onClick={() => act(r.id, "complete", {}, "Donation marked completed!")}
                      className="btn-primary px-3.5 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        title="Reject NGO Request"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Provide an optional reason for declining{" "}
            <span className="font-semibold">{rejectModal?.ngo_name}</span>&apos;s request.
          </p>
          <textarea
            rows="3"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="input-field"
            placeholder="e.g., Pickup window conflicts with kitchen closing..."
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setRejectModal(null)} className="btn-secondary">Cancel</button>
            <button
              onClick={() => act(rejectModal.id, "reject", { reason: rejectReason }, "Request rejected.")}
              className="btn-danger"
            >
              Confirm Reject
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
