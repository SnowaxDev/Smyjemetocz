import React from "react";

const RELOAD_KEY = "smyjemeto_chunk_reload";
// Matches the errors you get when a JS/CSS chunk 404s because the visitor has an
// old build cached after a deploy.
const CHUNK_RE = /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Failed to fetch dynamically/i;

/**
 * Catches render/runtime errors so a visitor never sees a blank white page.
 * A stale-cache chunk error auto-reloads once (guarded against a reload loop);
 * anything else shows a branded "something broke" card with a refresh + contact.
 * Uses inline styles on purpose — it must render even if the CSS chunk failed.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidMount() {
    // App mounted fine → allow a future stale-deploy reload to happen again.
    try { sessionStorage.removeItem(RELOAD_KEY); } catch (e) { /* ignore */ }
  }

  componentDidCatch(error) {
    const msg = String((error && error.message) || error || "");
    if (CHUNK_RE.test(msg)) {
      try {
        if (!sessionStorage.getItem(RELOAD_KEY)) {
          sessionStorage.setItem(RELOAD_KEY, "1");
          window.location.reload();
        }
      } catch (e) { /* ignore */ }
    }
  }

  handleReload = () => {
    try { sessionStorage.removeItem(RELOAD_KEY); } catch (e) { /* ignore */ }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
        padding: "24px", background: "#F7FBFD", color: "#0A1F33",
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
      }}>
        <div style={{
          maxWidth: "460px", width: "100%", textAlign: "center", background: "#fff",
          border: "1px solid #D7E0E8", borderRadius: "24px", padding: "40px 28px",
          boxShadow: "0 10px 30px rgba(10,31,51,.08)",
        }}>
          <div style={{
            width: "56px", height: "56px", margin: "0 auto", borderRadius: "16px",
            background: "#E6F4FB", color: "#0099DB", display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: "28px", fontWeight: 800,
          }}>!</div>
          <h1 style={{ fontSize: "22px", fontWeight: 800, margin: "18px 0 0" }}>Něco se pokazilo</h1>
          <p style={{ color: "#4F6478", margin: "10px 0 0", lineHeight: 1.6 }}>
            Zkuste stránku obnovit. Pokud potíže trvají, ozvěte se nám a rádi pomůžeme.
          </p>
          <button onClick={this.handleReload} style={{
            marginTop: "22px", background: "#0099DB", color: "#fff", border: "none",
            borderRadius: "999px", padding: "12px 26px", fontSize: "15px", fontWeight: 700,
            cursor: "pointer", fontFamily: "inherit",
          }}>Obnovit stránku</button>
          <p style={{ marginTop: "22px", fontSize: "14px", color: "#4F6478" }}>
            <a href="tel:+420730588372" style={{ color: "#0099DB", fontWeight: 600, textDecoration: "none" }}>+420 730 588 372</a>
            {" · "}
            <a href="mailto:info@smyjemeto.cz" style={{ color: "#0099DB", fontWeight: 600, textDecoration: "none" }}>info@smyjemeto.cz</a>
          </p>
        </div>
      </div>
    );
  }
}
