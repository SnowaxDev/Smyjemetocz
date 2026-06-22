import React, { Suspense, lazy } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import SluzbyPage from "./pages/SluzbyPage";
import PredAPoPage from "./pages/PredAPoPage";
import PoptavkaPage from "./pages/PoptavkaPage";
import ONasPage from "./pages/ONasPage";
import KontaktPage from "./pages/KontaktPage";
import GdprPage from "./pages/GdprPage";
import CityPage from "./pages/CityPage";
import { AuthProvider } from "./lib/auth";

// Admin is code-split — public visitors never download the dashboard bundle.
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminLeads = lazy(() => import("./pages/admin/AdminLeads"));
const AdminPortfolio = lazy(() => import("./pages/admin/AdminPortfolio"));

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center text-slateMuted">Načítám…</div>
);

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public */}
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/sluzby" element={<SluzbyPage />} />
              <Route path="/pred-a-po" element={<PredAPoPage />} />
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
              <Route path="portfolio" element={<AdminPortfolio />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
