import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import NetworkBackground from "./components/NetworkBackground";
import PublicLayout from "./layouts/PublicLayout";
import DashboardLayout from "./layouts/DashboardLayout";

// Public pages
import LandingPage from "./pages/public/LandingPage";
import AboutPage from "./pages/public/AboutPage";
import ContactPage from "./pages/public/ContactPage";
import LoginPage from "./pages/public/LoginPage";
import RegisterPage from "./pages/public/RegisterPage";

// Shared pages
import NotificationsPage from "./pages/shared/NotificationsPage";
import ProfilePage from "./pages/shared/ProfilePage";

// Restaurant pages
import RestaurantDashboardPage from "./pages/restaurant/RestaurantDashboardPage";
import CreateDonationPage from "./pages/restaurant/CreateDonationPage";
import ManageDonationsPage from "./pages/restaurant/ManageDonationsPage";
import IncomingRequestsPage from "./pages/restaurant/IncomingRequestsPage";
import RestaurantHistoryPage from "./pages/restaurant/RestaurantHistoryPage";

// NGO pages
import NGODashboardPage from "./pages/ngo/NGODashboardPage";
import ExploreDonationsPage from "./pages/ngo/ExploreDonationsPage";
import DonationDetailsPage from "./pages/ngo/DonationDetailsPage";
import NearbyMapPage from "./pages/ngo/NearbyMapPage";
import MyRequestsPage from "./pages/ngo/MyRequestsPage";

// Admin pages
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminEntitiesPage from "./pages/admin/AdminEntitiesPage";
import AdminDonationsPage from "./pages/admin/AdminDonationsPage";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <NetworkBackground />
          <div className="relative z-10 min-h-screen">
          <Routes>
            {/* Public routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Restaurant routes */}
            <Route
              path="/restaurant"
              element={
                <ProtectedRoute allowedRoles={["RESTAURANT"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<RestaurantDashboardPage />} />
              <Route path="create-donation" element={<CreateDonationPage />} />
              <Route path="donations/:id/edit" element={<CreateDonationPage />} />
              <Route path="donations" element={<ManageDonationsPage />} />
              <Route path="requests" element={<IncomingRequestsPage />} />
              <Route path="history" element={<RestaurantHistoryPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* NGO routes */}
            <Route
              path="/ngo"
              element={
                <ProtectedRoute allowedRoles={["NGO"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<NGODashboardPage />} />
              <Route path="explore" element={<ExploreDonationsPage />} />
              <Route path="donations/:id" element={<DonationDetailsPage />} />
              <Route path="map" element={<NearbyMapPage />} />
              <Route path="requests" element={<MyRequestsPage mode="all" />} />
              <Route path="pickups" element={<MyRequestsPage mode="pickups" />} />
              <Route path="history" element={<MyRequestsPage mode="history" />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Admin routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="restaurants" element={<AdminEntitiesPage type="restaurants" />} />
              <Route path="ngos" element={<AdminEntitiesPage type="ngos" />} />
              <Route path="donations" element={<AdminDonationsPage />} />
              <Route path="reports" element={<AdminDashboardPage reportsView />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </div>
        </ToastProvider>
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
