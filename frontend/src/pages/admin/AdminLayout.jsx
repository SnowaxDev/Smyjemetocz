import React from "react";
import { NavLink, Outlet, Navigate, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { LayoutDashboard, Inbox, Images, LogOut, ExternalLink } from "lucide-react";

const NAV = [
  { to: "/admin", label: "Přehled", icon: LayoutDashboard, end: true },
  { to: "/admin/leads", label: "Poptávky", icon: Inbox },
  { to: "/admin/portfolio", label: "Galerie Před/Po", icon: Images },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const nav = useNavigate();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slateMuted">Načítám…</div>;
  }
  if (!user) return <Navigate to="/admin/login" replace />;

  const doLogout = () => {
    logout();
    nav("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-mist flex">
      <aside className="hidden md:flex flex-col w-64 bg-ink text-mist p-5 sticky top-0 h-screen">
        <Link to="/admin" className="flex items-center gap-2 font-display font-extrabold text-white text-lg">
          <span className="inline-flex w-9 h-9 rounded-full bg-blue items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M12 2c3.5 5 6 8.5 6 12a6 6 0 11-12 0c0-3.5 2.5-7 6-12z"/></svg>
          </span>
          smyje<span className="text-blue">meto</span>
        </Link>
        <p className="mt-1 text-xs text-mist/60 ml-11">Admin dashboard</p>

        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              data-testid={`admin-nav-${it.to.split("/").pop() || "home"}`}
              className={({isActive}) => `flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                isActive ? "bg-blue text-white" : "text-mist/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <it.icon className="w-4 h-4" /> {it.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs text-mist/70 hover:text-white hover:bg-white/5">
            <ExternalLink className="w-3.5 h-3.5"/> Otevřít web
          </a>
          <div className="border-t border-white/10 pt-3 px-1 text-xs text-mist/60">
            <p className="truncate">{user.email}</p>
            <button data-testid="admin-logout" onClick={doLogout} className="mt-2 inline-flex items-center gap-2 text-mist/80 hover:text-white">
              <LogOut className="w-3.5 h-3.5"/> Odhlásit
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-30 bg-ink text-mist px-4 py-3 flex items-center justify-between">
        <Link to="/admin" className="font-display font-bold text-white">smyje<span className="text-blue">meto</span> admin</Link>
        <button onClick={doLogout} className="text-xs text-mist/80 inline-flex items-center gap-1"><LogOut className="w-3.5 h-3.5"/>Odhlásit</button>
      </header>

      <main className="flex-1 min-w-0 md:p-0 pt-14 md:pt-0">
        <div className="md:hidden bg-white border-b border-line overflow-x-auto sticky top-12 z-20">
          <div className="flex gap-1 px-3 py-2">
            {NAV.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.end}
                className={({isActive}) => `shrink-0 inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-display font-semibold ${
                  isActive ? "bg-blue text-white" : "bg-mist text-ink"
                }`}
              >
                <it.icon className="w-3.5 h-3.5"/> {it.label}
              </NavLink>
            ))}
          </div>
        </div>

        <div className="p-5 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
