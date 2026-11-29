import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { RewardNotifier } from "@/components/RewardNotifier";
import { PayoutNotifier } from "@/components/PayoutNotifier";

const Index = lazy(() => import("./pages/Index.tsx"));
const Auth = lazy(() => import("./pages/Auth.tsx"));
const Points = lazy(() => import("./pages/Points.tsx"));
const AdminAds = lazy(() => import("./pages/AdminAds.tsx"));
const WalletAdmin = lazy(() => import("./pages/WalletAdmin.tsx"));
const AdsPage = lazy(() => import("./pages/AdsPage.tsx"));
const ManagedAds = lazy(() => import("./pages/ManagedAds.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const Fallback = () => (
  <div className="min-h-screen flex items-center justify-center text-muted-foreground">
    <div className="animate-pulse">...</div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-center" />
      <BrowserRouter>
        <AuthProvider>
          <UpdatePrompt />
          <RewardNotifier />
          <PayoutNotifier />
          <Suspense fallback={<Fallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/points" element={<Points />} />
              <Route path="/admin/ads" element={<AdminAds />} />
              <Route path="/wallet" element={<WalletAdmin />} />
              <Route path="/ads" element={<AdsPage />} />
              <Route path="/ads/managed" element={<ManagedAds />} />
              <Route path="/auth" element={<Auth />} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
