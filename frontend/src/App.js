import React from "react";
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
import AdminLogin from "./pages/admin/AdminLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminHome from "./pages/admin/AdminHome";
import AdminLeads from "./pages/admin/AdminLeads";
import AdminPortfolio from "./pages/admin/AdminPortfolio";
import { AuthProvider } from "./lib/auth";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
