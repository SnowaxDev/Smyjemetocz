import React, { useState, useEffect } from "react";
// Tailwind/shadcn styly jen pro administraci (veřejný web má vlastní CSS nového designu).
import "@/index.css";
import { useNavigate, Navigate } from "react-router-dom";
import { Lock, Mail, LogIn } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { formatApiError } from "../../lib/api";
import Bubbles from "../../components/Bubbles";

export default function AdminLogin() {
  const { user, loading, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Admin — smyjemeto.cz";
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      nav("/admin", { replace: true });
    } catch (ex) {
      setErr(formatApiError(ex.response?.data?.detail) || ex.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="admin-login"
      className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{ background: "radial-gradient(900px 500px at 20% 10%, rgba(34,211,238,0.18), transparent 60%), linear-gradient(180deg,#F7FBFD 0%,#FFFFFF 100%)" }}
    >
      <Bubbles count={14} />
      <form
        onSubmit={submit}
        className="relative w-full max-w-md rounded-[40px] bg-white border border-line shadow-water p-8 md:p-10"
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex w-12 h-12 rounded-2xl bg-blue text-white items-center justify-center shadow-water">
            <Lock className="w-6 h-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-black text-ink">Admin</h1>
            <p className="text-xs text-slateMuted">smyjemeto.cz dashboard</p>
          </div>
        </div>

        <div className="mt-7 space-y-4">
          <label className="block">
            <span className="block text-sm font-display font-semibold text-ink mb-2">E-mail</span>
            <div className="relative">
              <Mail className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2"/>
              <input
                data-testid="admin-email"
                type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required
                className="w-full rounded-2xl border border-line bg-white pl-10 pr-4 py-3 outline-none focus:border-blue transition-colors"
                placeholder="admin@smyjemeto.cz"
              />
            </div>
          </label>
          <label className="block">
            <span className="block text-sm font-display font-semibold text-ink mb-2">Heslo</span>
            <div className="relative">
              <Lock className="w-4 h-4 text-slateMuted absolute left-4 top-1/2 -translate-y-1/2"/>
              <input
                data-testid="admin-password"
                type="password" value={password} onChange={(e)=>setPassword(e.target.value)} required
                className="w-full rounded-2xl border border-line bg-white pl-10 pr-4 py-3 outline-none focus:border-blue transition-colors"
                placeholder="••••••••"
              />
            </div>
          </label>
        </div>

        {err && <p data-testid="admin-login-error" className="mt-4 text-sm text-red-600">{err}</p>}

        <button
          data-testid="admin-submit"
          type="submit" disabled={submitting}
          className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-pill bg-blue text-white px-6 py-3 font-display font-semibold shadow-water hover:bg-ink disabled:opacity-60 transition-colors"
        >
          <LogIn className="w-5 h-5" /> {submitting ? "Přihlašuji..." : "Přihlásit"}
        </button>
        <a href="/" className="block text-center text-xs text-slateMuted mt-6 hover:text-blue">← Zpět na web</a>
      </form>
    </div>
  );
}
