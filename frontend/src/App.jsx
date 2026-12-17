import { Navigate, Route, Routes } from "react-router-dom";
import { SuperAdminDashboardPage } from "./features/admin/SuperAdminDashboardPage";
import { CommercialDashboardPage } from "./features/commercial/CommercialDashboardPage";
import { CommercialSettingsPage } from "./features/commercial/CommercialSettingsPage";
import { AuthProvider } from "./features/authentication/AuthContext";
import { LoginPage } from "./features/authentication/LoginPage";
import { MerchantActivationPage } from "./features/authentication/MerchantActivationPage";
import { ResetPasswordPage } from "./features/authentication/ResetPasswordPage";
import { CustomerPortalPage } from "./features/customer-portal/CustomerPortalPage";
import { LandingPage } from "./features/landing/LandingPage";
import { MerchantDashboardPage } from "./features/merchant/MerchantDashboardPage";
import { MerchantScannerPage } from "./features/merchant/MerchantScannerPage";
import { StandOnboardingPage } from "./features/stand-onboarding/StandOnboardingPage";
import { ProtectedRoute } from "./routes/ProtectedRoute";

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/activate/:token" element={<MerchantActivationPage />} />
        <Route path="/forgot-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/s/:standCode" element={<StandOnboardingPage />} />
        <Route path="/portal/:passToken" element={<CustomerPortalPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
              <SuperAdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/commercial"
          element={
            <ProtectedRoute allowedRoles={["COMMERCIAL"]}>
              <CommercialDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/commercial/settings"
          element={
            <ProtectedRoute allowedRoles={["COMMERCIAL"]}>
              <CommercialSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/merchant"
          element={
            <ProtectedRoute allowedRoles={["MERCHANT_OWNER"]}>
              <MerchantDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/scanner"
          element={
            <ProtectedRoute allowedRoles={["MERCHANT_OWNER", "MERCHANT_STAFF"]}>
              <MerchantScannerPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
