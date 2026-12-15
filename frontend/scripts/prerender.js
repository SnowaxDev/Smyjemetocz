/* Předrenderování stránek nového designu po `yarn build`.
   Pro každou stránku z src/novy-design/pages/*.json vznikne hotové HTML (hlavička se SEO + obsah),
   které React v prohlížeči jen „oživí“ (hydrateRoot). Vyhledávače i AI roboti tak dostanou plný obsah bez JS.
     build/index.html        → domovská stránka (předrenderovaná)
     build/p/<klic>.html     → ostatní stránky (vercel.json je na ně přepisuje)
     build/app.html          → prázdná SPA šablona pro administraci (/admin…)
     build/404.html          → stránka 404 (src/novy-design/notfound.json); Vercel ji vrací se stavem 404
                               pro každou adresu, která neodpovídá žádné stránce ani přepisu
   Spuštění: node scripts/prerender.js (vercel.json buildCommand) */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const BUILD = path.join(ROOT, "build");
const ND = path.join(ROOT, "src", "novy-design");
const WA_URL = "https://wa.me/420730588372?text=Dobr%C3%BD%20den%2C%20m%C3%A1m%20z%C3%A1jem%20o%20posudek%20zdarma.";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escText = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

const template = fs.readFileSync(path.join(BUILD, "index.html"), "utf8");
if (!template.includes('<div id="root"></div>')) throw new Error("build/index.html: chybí <div id=\"root\"></div>");
fs.writeFileSync(path.join(BUILD, "app.html"), template);

const shell = JSON.parse(fs.readFileSync(path.join(ND, "shell.json"), "utf8"));
const pagesDir = path.join(ND, "pages");
fs.mkdirSync(path.join(BUILD, "p"), { recursive: true });

function headTags(page) {
  const out = [];
  for (const it of page.head || []) {
    const attrs = Object.entries(it.attrs || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
    if (it.tag === "script") out.push(`<script${attrs} data-nd-head>${String(it.text).replace(/</g, "\\u003c")}</script>`);
    else out.push(`<${it.tag}${attrs} data-nd-head>`);
  }
  out.push(`<style data-nd-head>${page.css || ""}</style>`);
  return out.join("");
}

function render(page) {
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escText(page.title)}</title>`);
  html = html.replace(/<meta name="description"[^>]*>/, "");
  html = html.replace("</head>", headTags(page) + "</head>");
  const body =
    `<div class="topbar">${shell.topbar}</div>` +
    `<header class="nav">${shell.header}</header>` +
    `<main>${page.html}</main>` +
    `<footer class="footer">${shell.footer}</footer>` +
    `<a class="wa-float" href="${esc(WA_URL)}" aria-label="Napsat na WhatsApp">${shell.wa}</a>`;
  return html.replace('<div id="root"></div>', `<div id="root" data-prerendered>${body}</div>`);
}

let n = 0;
for (const fn of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".json"))) {
  const key = fn.slice(0, -5);
  const page = JSON.parse(fs.readFileSync(path.join(pagesDir, fn), "utf8"));
  const out = key === "index" ? path.join(BUILD, "index.html") : path.join(BUILD, "p", key + ".html");
  fs.writeFileSync(out, render(page));
  n++;
}
// Stránka 404 — mimo pages/, aby se z ní nestala platná adresa
fs.writeFileSync(path.join(BUILD, "404.html"), render(JSON.parse(fs.readFileSync(path.join(ND, "notfound.json"), "utf8"))));
console.log(`prerender: ${n} stránek nového designu + 404 hotovo`);
