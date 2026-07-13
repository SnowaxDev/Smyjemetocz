import React from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import BlurFade from "../components/BlurFade";
import Seo from "../components/Seo";

export default function GdprPage() {
  return (
    <section className="bg-white">
      <Seo
        title="Ochrana osobních údajů (GDPR) | smyjemeto.cz"
        description="Jak smyjemeto.cz zpracovává a chrání vaše osobní údaje z poptávkového formuláře. Vaše práva, doba uchování a kontakt."
        path="/gdpr"
        breadcrumbs={[{ name: "Domů", path: "/" }, { name: "GDPR", path: "/gdpr" }]}
      />
      <div className="container-x py-16 md:py-24 max-w-4xl">
        <BlurFade>
          <span className="inline-flex items-center gap-2 rounded-pill bg-mist text-blue px-4 py-1.5 text-xs font-display font-semibold">
            <Shield className="w-3.5 h-3.5" /> GDPR
          </span>
          <h1 className="mt-4 font-display text-4xl md:text-5xl font-black text-ink">Ochrana osobních údajů</h1>
          <p className="mt-3 text-slateMuted">Poslední aktualizace: prosinec 2025</p>
        </BlurFade>

        <div className="prose prose-slate mt-10 max-w-none">
          <Section title="1. Kdo jsme">
            <p>
              Provozovatelem webu <b>smyjemeto.cz</b> je <b>Dušan Macháček</b>,
              IČO: <b>24889229</b>, se sídlem Fibichova 1294, 544 01 Dvůr Králové nad Labem
              (kontakt: <a href="mailto:info@smyjemeto.cz" className="text-blue">info@smyjemeto.cz</a>,
              tel. <a href="tel:+420702819973" className="text-blue">+420 702 819 973</a>).
            </p>
          </Section>

          <Section title="2. Jaké údaje zpracováváme">
            <ul>
              <li>Identifikační a kontaktní údaje, které sami zadáte do formuláře poptávky (jméno, telefon, e-mail, město).</li>
              <li>Obsah zprávy a případné fotografie znečištění, které dobrovolně přiložíte.</li>
              <li>Technické údaje (IP adresa, typ prohlížeče, čas návštěvy) zaznamenané serverem.</li>
            </ul>
          </Section>

          <Section title="3. Proč to zpracováváme">
            <ul>
              <li>Abychom vám mohli odpovědět, zaslat posudek a domluvit termín čištění (oprávněný zájem a plnění smlouvy).</li>
              <li>Pro ochranu provozu webu (anti-spam, logy přístupů).</li>
              <li>S vaším souhlasem pro anonymní analytiku návštěvnosti.</li>
            </ul>
          </Section>

          <Section title="4. Jak dlouho údaje uchováváme">
            <p>
              Poptávky a komunikaci uchováváme po dobu nezbytně nutnou pro vyřízení zakázky, nejdéle však 24 měsíců.
              Poté data anonymizujeme nebo smažeme. Účetní doklady archivujeme dle zákonných lhůt.
            </p>
          </Section>

          <Section title="5. Komu údaje předáváme">
            <p>
              Nepředáváme údaje třetím stranám pro marketingové účely. Využíváme pouze technické zpracovatele
              (cloudový hosting, e-mailová služba <i>Resend</i>) — všichni se zavázali ke standardům GDPR.
            </p>
          </Section>

          <Section title="6. Vaše práva">
            <ul>
              <li>Právo na přístup k údajům, opravu a výmaz.</li>
              <li>Právo na omezení zpracování a přenositelnost.</li>
              <li>Právo vznést námitku proti zpracování a podat stížnost u Úřadu pro ochranu osobních údajů.</li>
            </ul>
            <p>Žádost stačí poslat e‑mailem na <a href="mailto:info@smyjemeto.cz" className="text-blue">info@smyjemeto.cz</a>.</p>
          </Section>

          <Section title="7. Cookies">
            <p>
              Web používá pouze technicky nezbytné cookies. Pokud souhlasíte, zapneme i analytické cookies pro měření návštěvnosti.
              Vaši volbu si můžete kdykoli změnit smazáním cookies v prohlížeči.
            </p>
          </Section>
        </div>

        <div className="mt-12 rounded-[32px] bg-mist border border-line p-6 text-center">
          <p className="text-slateMuted">Máte dotaz k vašim údajům?</p>
          <Link to="/kontakt" className="mt-3 inline-flex items-center gap-2 rounded-pill bg-blue text-white px-5 py-2.5 font-display font-semibold shadow-water hover:bg-ink transition-colors">
            Napište nám
          </Link>
        </div>
      </div>
    </section>
  );
}

function Section({ title, children }) {
  return (
    <div className="mt-8">
      <h2 className="font-display text-2xl md:text-3xl font-bold text-ink">{title}</h2>
      <div className="mt-3 text-slateMuted leading-relaxed [&_a]:text-blue [&_a]:underline [&_li]:my-1">{children}</div>
    </div>
  );
}
