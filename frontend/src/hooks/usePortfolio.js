import { useEffect, useState } from "react";
import api from "../lib/api";

/**
 * Fetches the real, admin-uploaded portfolio (before/after of actual jobs)
 * and exposes handy views of it. Nothing here is fabricated — if the admin
 * hasn't uploaded anything yet, `items` is empty and callers fall back to
 * clearly-labelled illustrative imagery.
 *
 *   items       – newest-first list of real jobs
 *   loading     – true until the request settles
 *   latest      – newest real job (or null)
 *   byCategory  – { [service]: newestItemOfThatService }
 *   afterByCategory(slug) – real "after" photo for a service, or null
 */
export default function usePortfolio() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .get("/portfolio")
      .then((r) => { if (alive) setItems(Array.isArray(r.data) ? r.data : []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const latest = items[0] || null;
  const byCategory = {};
  for (const it of items) {
    if (it?.category && !byCategory[it.category]) byCategory[it.category] = it;
  }
  const afterByCategory = (slug) => byCategory[slug]?.after || null;

  return { items, loading, latest, byCategory, afterByCategory };
}
