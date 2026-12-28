import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Bell,
  Building2,
  ClipboardList,
  Compass,
  History,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  Package,
  PlusCircle,
  ShieldCheck,
  Store,
  Truck,
  User,
  Users,
  BarChart3,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import ThemeToggle from "../components/ThemeToggle";

const NAV_BY_ROLE = {
  RESTAURANT: [
    { to: "/restaurant/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/restaurant/create-donation", label: "Create Donation", icon: PlusCircle },
    { to: "/restaurant/donations", label: "Manage Donations", icon: Package },
    { to: "/restaurant/requests", label: "Incoming Requests", icon: ClipboardList },
    { to: "/restaurant/history", label: "Donation History", icon: History },
    { to: "/restaurant/notifications", label: "Notifications", icon: Bell },
    { to: "/restaurant/profile", label: "Profile", icon: User },
  ],
  NGO: [
    { to: "/ngo/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/ngo/explore", label: "Explore Donations", icon: Compass },
    { to: "/ngo/map", label: "Nearby Map", icon: MapPin },
    { to: "/ngo/requests", label: "My Requests", icon: ClipboardList },
    { to: "/ngo/pickups", label: "Pickup Tracking", icon: Truck },
    { to: "/ngo/history", label: "Donation History", icon: History },
    { to: "/ngo/notifications", label: "Notifications", icon: Bell },
    { to: "/ngo/profile", label: "Profile", icon: User },
  ],
  ADMIN: [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/restaurants", label: "Restaurants", icon: Store },
    { to: "/admin/ngos", label: "NGOs", icon: Building2 },
    { to: "/admin/donations", label: "Donations", icon: Package },
    { to: "/admin/reports", label: "Reports & Analytics", icon: BarChart3 },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const navItems = NAV_BY_ROLE[user?.role] || [];
  const notifPath =
    user?.role === "RESTAURANT"
      ? "/restaurant/notifications"
      : user?.role === "NGO"
      ? "/ngo/notifications"
      : null;

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const { data } = await api.get("/notifications/unread-count/");
        if (active) setUnreadCount(data.unread_count || 0);
      } catch {
        // silent
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const roleBadge = {
    RESTAURANT: { label: "Restaurant", cls: "bg-brand-50 text-brand-700" },
    NGO: { label: "NGO Partner", cls: "bg-sky-50 text-sky-700" },
    ADMIN: { label: "Administrator", cls: "bg-purple-50 text-purple-700" },
  }[user?.role] || { label: user?.role, cls: "bg-slate-100 text-slate-700" };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-warm/85 backdrop-blur-xl dark:bg-deep/90">
      <div className="flex items-center justify-between border-b border-forest/10 px-5 py-4 dark:border-sage/15">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-forest text-lime shadow-sm dark:bg-lime dark:text-deep">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-deep dark:text-warm">
            Food<span className="text-forest dark:text-lime">Loop</span>
          </span>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${roleBadge.cls}`}>
          {user?.role === "ADMIN" && <ShieldCheck className="h-3.5 w-3.5" />}
          {roleBadge.label}
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-250 ${
                isActive
                  ? "bg-forest text-cream shadow-sm dark:bg-lime dark:text-deep"
                  : "text-deep/75 hover:bg-sage/25 hover:text-forest dark:text-cream/80 dark:hover:bg-sage/15 dark:hover:text-lime"
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </span>
            {label === "Notifications" && unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 rounded-xl bg-slate-50 p-3">
          <p className="truncate text-sm font-semibold text-slate-900">{user?.full_name}</p>
          <p className="truncate text-xs text-slate-500">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-transparent">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-forest/10 bg-warm/80 backdrop-blur-xl shadow-sm dark:border-sage/15 dark:bg-deep/85 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-forest/10 bg-cream/80 px-4 backdrop-blur-xl shadow-sm dark:border-sage/15 dark:bg-deep/80 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user?.restaurant_profile?.name ||
                  user?.ngo_profile?.organization_name ||
                  user?.full_name}
              </p>
              <p className="text-xs text-slate-500">Smart Food Redistribution Workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {notifPath && (
              <Link
                to={notifPath}
                className="relative rounded-xl border border-slate-200/80 bg-white/80 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-emerald-600 dark:border-emerald-500/25 dark:bg-emerald-950/60 dark:text-slate-200 dark:hover:text-emerald-300"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            <Link
              to="/"
              className="hidden rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:inline-block"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet context={{ refreshUnread: () => api.get("/notifications/unread-count/").then(({ data }) => setUnreadCount(data.unread_count || 0)).catch(() => {}) }} />
        </main>
      </div>
    </div>
  );
}
