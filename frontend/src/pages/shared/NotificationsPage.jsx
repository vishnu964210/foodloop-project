import { useEffect, useState } from "react";
import { Bell, CheckCheck, Check } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import api, { extractErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import EmptyState from "../../components/EmptyState";
import { formatDateTime } from "../../utils/formatters";

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { showToast } = useToast();
  const outletCtx = useOutletContext();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/notifications/", {
        params: unreadOnly ? { unread: "true" } : {},
      });
      setItems(data.results || data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [unreadOnly]);

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read/`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      outletCtx?.refreshUnread?.();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/notifications/mark-all-read/");
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      outletCtx?.refreshUnread?.();
      showToast("All notifications marked as read.");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">Stay updated on donation requests, approvals, pickups, and expiry alerts.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setUnreadOnly((v) => !v)}
            className={unreadOnly ? "btn-primary" : "btn-secondary"}
          >
            {unreadOnly ? "Showing Unread" : "Filter Unread"}
          </button>
          <button onClick={markAllRead} className="btn-secondary">
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description={unreadOnly ? "You're all caught up!" : "Activity alerts will appear here."}
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`card flex items-start justify-between gap-4 p-4 transition ${
                !n.is_read ? "border-brand-200 bg-brand-50/40" : ""
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                  <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                </div>
                <p className="text-sm text-slate-600">{n.message}</p>
                <p className="text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
              </div>
              {!n.is_read && (
                <button
                  onClick={() => markRead(n.id)}
                  className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
