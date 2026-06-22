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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/sluzby" element={<SluzbyPage />} />
          <Route path="/pred-a-po" element={<PredAPoPage />} />
          <Route path="/poptavka" element={<PoptavkaPage />} />
          <Route path="/o-nas" element={<ONasPage />} />
          <Route path="/kontakt" element={<KontaktPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
