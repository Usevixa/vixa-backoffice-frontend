import React, { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";
import { MainLayout } from "@/components/layout/MainLayout";
import { PageLoader } from "@/components/layout/PageLoader";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import Login from "@/pages/Login";
const Dashboard = lazyWithRetry(() => import("@/pages/Dashboard"));
const Users = lazyWithRetry(() => import("@/pages/Users"));
const Wallets = lazyWithRetry(() => import("@/pages/Wallets"));
const OxsSend = lazyWithRetry(() => import("@/pages/OxsSend"));
const OxsReceive = lazyWithRetry(() => import("@/pages/OxsReceive"));
const OxsSwap = lazyWithRetry(() => import("@/pages/OxsSwap"));
const Deposits = lazyWithRetry(() => import("@/pages/Deposits"));
const Withdrawals = lazyWithRetry(() => import("@/pages/Withdrawals"));
const TransactionHistory = lazyWithRetry(() => import("@/pages/TransactionHistory"));
const Kyc = lazyWithRetry(() => import("@/pages/Kyc"));
const Rates = lazyWithRetry(() => import("@/pages/Rates"));
const Webhooks = lazyWithRetry(() => import("@/pages/Webhooks"));
const ReconciliationSettlement = lazyWithRetry(() => import("@/pages/ReconciliationSettlement"));
const Settings = lazyWithRetry(() => import("@/pages/Settings"));
const AdminRoles = lazyWithRetry(() => import("@/pages/AdminRoles"));
const Onboarding = lazyWithRetry(() => import("@/pages/Onboarding"));
const VaultManagement = lazyWithRetry(() => import("@/pages/VaultManagement"));
const CampaignRewards = lazyWithRetry(() => import("@/pages/CampaignRewards"));
const CampaignReferrals = lazyWithRetry(() => import("@/pages/CampaignReferrals"));
const RewardEnrolments = lazyWithRetry(() => import("@/pages/RewardEnrolments"));
const ForceChangePassword = lazyWithRetry(() => import("@/pages/ForceChangePassword"));
const AcceptInvite = lazyWithRetry(() => import("@/pages/AcceptInvite"));
const NotFound = lazyWithRetry(() => import("@/pages/NotFound"));

const queryClient = new QueryClient();

function ProtectedRoute({ element }: { element: React.ReactElement }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.mustChangePassword) return <Navigate to="/force-change-password" replace />;
  return element;
}

function ForcePasswordRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user?.mustChangePassword) return <Navigate to="/" replace />;
  return <ForceChangePassword />;
}

function AppRoutes() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    // Covers routes outside MainLayout (force-change-password, accept-invite, 404);
    // MainLayout has its own boundary so the sidebar stays visible.
    <Suspense fallback={<PageLoader fullScreen />}>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
        <Route element={<MainLayout />}>
          <Route path="/" element={<ProtectedRoute element={<Dashboard />} />} />
          <Route path="/users" element={<ProtectedRoute element={<Users />} />} />
          <Route path="/wallets" element={<ProtectedRoute element={<Wallets />} />} />
          <Route path="/vaults" element={<ProtectedRoute element={<VaultManagement />} />} />
          <Route path="/oxs-send" element={<ProtectedRoute element={<OxsSend />} />} />
          <Route path="/oxs-receive" element={<ProtectedRoute element={<OxsReceive />} />} />
          <Route path="/oxs-swap" element={<ProtectedRoute element={<OxsSwap />} />} />
          <Route path="/deposits" element={<ProtectedRoute element={<Deposits />} />} />
          <Route path="/withdrawals" element={<ProtectedRoute element={<Withdrawals />} />} />
          <Route path="/transaction-history" element={<ProtectedRoute element={<TransactionHistory />} />} />
          <Route path="/kyc" element={<ProtectedRoute element={<Kyc />} />} />
          <Route path="/rates" element={<ProtectedRoute element={<Rates />} />} />
          <Route path="/webhooks" element={<ProtectedRoute element={<Webhooks />} />} />
          <Route path="/reconciliation" element={<ProtectedRoute element={<ReconciliationSettlement />} />} />
          <Route path="/settings" element={<ProtectedRoute element={<Settings />} />} />
          <Route path="/admin-roles" element={<ProtectedRoute element={<AdminRoles />} />} />
          <Route path="/onboarding" element={<ProtectedRoute element={<Onboarding />} />} />
          <Route path="/campaign/rewards" element={<ProtectedRoute element={<CampaignRewards />} />} />
          <Route path="/campaign/referrals" element={<ProtectedRoute element={<CampaignReferrals />} />} />
          <Route path="/campaign/rewards/:rewardId/enrolments" element={<ProtectedRoute element={<RewardEnrolments />} />} />
        </Route>
        <Route path="/force-change-password" element={<ForcePasswordRoute />} />
        <Route path="/admin/accept-invite" element={<AcceptInvite />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-right" />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
