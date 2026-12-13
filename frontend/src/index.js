import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "@/App";
import { keyForPath, loadPage } from "@/novy-design/pages";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

const app = (
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);

const container = document.getElementById("root");

function start() {
  // Stránky nového designu jsou při buildu předrenderované (scripts/prerender.js) — React je jen „oživí“,
  // takže se obsah nepřekresluje (rychlé LCP, žádné probliknutí). Ostatní adresy (admin) se vykreslí normálně.
  if (container.hasAttribute("data-prerendered") && container.firstElementChild) {
    ReactDOM.hydrateRoot(container, app);
  } else {
    container.textContent = "";
    ReactDOM.createRoot(container).render(app);
  }
}

// Data aktuální stránky načíst ještě před prvním vykreslením (hydratace musí sedět 1:1).
const key = keyForPath(window.location.pathname);
if (key) loadPage(key).then(start, start);
else start();
