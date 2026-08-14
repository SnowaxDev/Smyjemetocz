import React, { Suspense, lazy, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import HomePage from "./pages/HomePage";
import SluzbyPage from "./pages/SluzbyPage";
import PredAPoPage from "./pages/PredAPoPage";
import RealizacePage from "./pages/RealizacePage";
import PoptavkaPage from "./pages/PoptavkaPage";
import ONasPage from "./pages/ONasPage";
import KontaktPage from "./pages/KontaktPage";
import GdprPage from "./pages/GdprPage";
import CityPage from "./pages/CityPage";
import { AuthProvider } from "./lib/auth";
import { initAnalytics, trackPageview } from "./lib/analytics";

// Admin is code-split — public visitors never download the dashboard bundle.
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminLeads = lazy(() => import("./pages/admin/AdminLeads"));
const AdminClients = lazy(() => import("./pages/admin/AdminClients"));
const AdminPortfolio = lazy(() => import("./pages/admin/AdminPortfolio"));

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center text-slateMuted">Načítám…</div>
);

// Initialises GA4 (once) and reports an SPA page_view on every route change.
function AnalyticsRouteTracker() {
  const location = useLocation();
  useEffect(() => {
    initAnalytics();
  }, []);
  useEffect(() => {
    // Defer one tick so document.title (set by <Seo>) is up to date.
    const t = setTimeout(() => trackPageview(location.pathname + location.search), 0);
    return () => clearTimeout(t);
  }, [location]);
  return null;
}

function App() {
  return (
    <ErrorBoundary>
    <AuthProvider>
      <BrowserRouter>
        <AnalyticsRouteTracker />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public */}
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/sluzby" element={<SluzbyPage />} />
              <Route path="/pred-a-po" element={<PredAPoPage />} />
              <Route path="/pred-a-po/:id" element={<RealizacePage />} />
              <Route path="/poptavka" element={<PoptavkaPage />} />
              <Route path="/o-nas" element={<ONasPage />} />
              <Route path="/kontakt" element={<KontaktPage />} />
              <Route path="/gdpr" element={<GdprPage />} />
              <Route path="/cisteni/:citySlug" element={<CityPage />} />
            </Route>

            {/* Admin */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminHome />} />
              <Route path="leads" element={<AdminLeads />} />
              <Route path="clients" element={<AdminClients />} />
              <Route path="portfolio" element={<AdminPortfolio />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
