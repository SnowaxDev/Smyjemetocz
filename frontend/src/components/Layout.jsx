import React, { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import WhatsAppFab from "./WhatsAppFab";
import CookieBanner from "./CookieBanner";
import MobileContactBar from "./MobileContactBar";

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    // pb-16 na mobilu: obsah ani patičku nepřekryje sticky lišta s kontaktem
    <div className="App min-h-screen flex flex-col pb-16 md:pb-0">
      <Navbar />
      <main className="flex-1 pt-[72px]">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppFab />
      <MobileContactBar />
      <CookieBanner />
    </div>
  );
}
