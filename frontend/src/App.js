import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import NdLayout from "./novy-design/NdLayout";
import NdPage from "./novy-design/NdPage";
import { AuthProvider } from "./lib/auth";
import { initAnalytics, trackPageview } from "./lib/analytics";

// Admin is code-split — public visitors never download the dashboard bundle (ani jeho Tailwind CSS).
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminLeads = lazy(() => import("./pages/admin/AdminLeads"));
const AdminClients = lazy(() => import("./pages/admin/AdminClients"));
const AdminPortfolio = lazy(() => import("./pages/admin/AdminPortfolio"));

const RouteFallback = () => (
  <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#4F6478", fontFamily: "Inter, system-ui, sans-serif" }}>
    Načítám…
  </div>
);

const Lazy = ({ children }) => <Suspense fallback={<RouteFallback />}>{children}</Suspense>;

// Initialises GA4 (once) and reports an SPA page_view on every route change.
function AnalyticsRouteTracker() {
  const location = useLocation();
  useEffect(() => {
    initAnalytics();
  }, []);
  useEffect(() => {
    // Defer so document.title (set by the page head) is up to date.
    const t = setTimeout(() => trackPageview(location.pathname + location.search), 50);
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
          <Routes>
              {/* Veřejný web — nový design (src/novy-design). Adresy zůstávají stejné jako u původního webu. */}
              <Route element={<NdLayout />}>
                <Route path="/" element={<NdPage />} />
                <Route path="/sluzby" element={<NdPage />} />
                <Route path="/pred-a-po" element={<NdPage />} />
                <Route path="/pred-a-po/:id" element={<Navigate to="/pred-a-po" replace />} />
                <Route path="/poptavka" element={<NdPage />} />
                <Route path="/o-nas" element={<NdPage />} />
                <Route path="/kontakt" element={<NdPage />} />
                <Route path="/gdpr" element={<NdPage />} />
                <Route path="/cisteni/:citySlug" element={<NdPage />} />
                <Route path="*" element={<NdPage />} />
              </Route>

              {/* Admin */}
              {/* Suspense jen kolem líně načítané administrace — veřejné stránky se hydratují bez něj. */}
              <Route path="/admin/login" element={<Lazy><AdminLogin /></Lazy>} />
              <Route path="/admin" element={<Lazy><AdminLayout /></Lazy>}>
                <Route index element={<Lazy><AdminHome /></Lazy>} />
                <Route path="leads" element={<Lazy><AdminLeads /></Lazy>} />
                <Route path="clients" element={<Lazy><AdminClients /></Lazy>} />
                <Route path="portfolio" element={<Lazy><AdminPortfolio /></Lazy>} />
              </Route>
            </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
