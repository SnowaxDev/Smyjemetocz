export const CONTACT = {
  phone: "+420 XXX XXX XXX",
  phoneLink: "tel:+420000000000",
  whatsappNumber: "420000000000",
  whatsappText: "Dobrý den, mám zájem o posudek zdarma.",
  email: "info@smyjemeto.cz",
  region: "Dvůr Králové nad Labem a okolí (~30 km)",
  city: "Dvůr Králové nad Labem",
  hours: "Po–Pá 8:00 – 18:00 · So 9:00 – 14:00",
  ico: "—",
};

export const waLink = (text = CONTACT.whatsappText) =>
  `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(text)}`;

export const SERVICES = [
  {
    slug: "fasada",
    title: "Fasády",
    short: "Vrátíme fasádě její původní barvu — bez chemie, jen tlaková voda a zkušenost.",
    desc: "Profesionální čištění fasád rodinných domů, bytových domů i komerčních objektů. Odstraníme řasy, mech, prach i městské nečistoty.",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80&auto=format&fit=crop",
    icon: "Home",
  },
  {
    slug: "dlazba",
    title: "Zámková dlažba",
    short: "Čistá dlažba bez pleveltu, mechu a vrostlých nečistot — jako nová.",
    desc: "Hloubkové čištění zámkové dlažby u domu, na chodnících i parkovacích plochách. Volitelné dosypání spár.",
    image: "https://images.unsplash.com/photo-1597047084897-51e81819a499?w=1200&q=80&auto=format&fit=crop",
    icon: "Grid",
  },
  {
    slug: "strecha",
    title: "Střechy",
    short: "Bezpečné čištění střešní krytiny od mechů, lišejníků a usazenin.",
    desc: "Šetrné odstranění organického porostu. Volitelně impregnace pro dlouhodobou ochranu.",
    image: "https://images.unsplash.com/photo-1635424709842-c0fc88d4c6a3?w=1200&q=80&auto=format&fit=crop",
    icon: "Cloud",
  },
  {
    slug: "terasa",
    title: "Terasy a dřevo",
    short: "Vrátíme dřevu i WPC terase přirozený vzhled — šetrně, bez poškození.",
    desc: "Citlivé čištění dřevěných teras, pergol a obkladů. Doporučíme i následnou olejovou ochranu.",
    image: "https://images.unsplash.com/photo-1582721478779-0ae163c05a60?w=1200&q=80&auto=format&fit=crop",
    icon: "Trees",
  },
  {
    slug: "cesta",
    title: "Příjezdové cesty",
    short: "Beton, dlažba, asfalt — odstraníme mastnotu, mech i pneumatikové stopy.",
    desc: "Vysokotlaké čištění příjezdových cest, dvorů a vjezdů. Bez chemikálií, jen voda a zkušenost.",
    image: "https://images.unsplash.com/photo-1572883454114-1cf0031ede2a?w=1200&q=80&auto=format&fit=crop",
    icon: "Car",
  },
  {
    slug: "ploty",
    title: "Ploty a brány",
    short: "Kov, dřevo nebo PVC — opět jako z obchodu.",
    desc: "Renovace plotů, zábradlí i bran. Odstraníme zoxidovanou vrstvu a vrátíme čistotu detailům.",
    image: "https://images.unsplash.com/photo-1599809275671-b5942cabc7a2?w=1200&q=80&auto=format&fit=crop",
    icon: "Fence",
  },
];

export const FAQ = [
  {
    q: "Kolik to bude stát?",
    a: "Cena vždy závisí na ploše, znečištění a přístupu. Proto vždy nabízíme bezplatný posudek na místě nebo z fotek — pak víte přesně, na čem jste.",
  },
  {
    q: "Používáte chemii?",
    a: "Primárně pracujeme s tlakovou vodou. Chemii nasazujeme jen tam, kde je opravdu třeba — a vždy biologicky šetrnou.",
  },
  {
    q: "Jak dlouho čištění trvá?",
    a: "Většinu rodinných domů zvládneme do jednoho dne. U větších projektů ihned po posouzení sdělíme přesný čas.",
  },
  {
    q: "Co potřebujete od nás?",
    a: "Přístup k vodě a elektřině. Zbytek vyřešíme my — včetně techniky, ochrany okolí i úklidu.",
  },
  {
    q: "Kam jezdíte?",
    a: "Dvůr Králové nad Labem a okolí do 30 km. Po dohodě i dál — ozvěte se nám.",
  },
  {
    q: "Jak rychle se ozvete?",
    a: "Většinou do několika hodin. Spěchá to? Napište na WhatsApp nebo zavolejte.",
  },
];

export const PORTFOLIO = [
  {
    id: 1,
    category: "fasada",
    title: "Fasáda rodinného domu",
    location: "Dvůr Králové n. L.",
    before: "https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=900&q=70&auto=format",
    after: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900&q=70&auto=format",
  },
  {
    id: 2,
    category: "dlazba",
    title: "Zámková dlažba — vjezd",
    location: "Trutnov",
    before: "https://images.unsplash.com/photo-1583255456564-6db78a4c5c01?w=900&q=70&auto=format",
    after: "https://images.unsplash.com/photo-1597047084897-51e81819a499?w=900&q=70&auto=format",
  },
  {
    id: 3,
    category: "strecha",
    title: "Střecha s mechem",
    location: "Jaroměř",
    before: "https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?w=900&q=70&auto=format",
    after: "https://images.unsplash.com/photo-1635424709842-c0fc88d4c6a3?w=900&q=70&auto=format",
  },
  {
    id: 4,
    category: "terasa",
    title: "Terasa z exotického dřeva",
    location: "Hradec Králové",
    before: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=70&auto=format",
    after: "https://images.unsplash.com/photo-1582721478779-0ae163c05a60?w=900&q=70&auto=format",
  },
  {
    id: 5,
    category: "cesta",
    title: "Příjezdová cesta",
    location: "Náchod",
    before: "https://images.unsplash.com/photo-1601564921647-b446839a013f?w=900&q=70&auto=format",
    after: "https://images.unsplash.com/photo-1572883454114-1cf0031ede2a?w=900&q=70&auto=format",
  },
  {
    id: 6,
    category: "ploty",
    title: "Plot a brána",
    location: "Dvůr Králové n. L.",
    before: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=70&auto=format",
    after: "https://images.unsplash.com/photo-1599809275671-b5942cabc7a2?w=900&q=70&auto=format",
  },
];

export const TEAM = [
  { name: "Tomáš", role: "Zakladatel & technik", img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80&auto=format&fit=crop" },
  { name: "Petr", role: "Vedoucí čety", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80&auto=format&fit=crop" },
  { name: "Jana", role: "Koordinace zakázek", img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80&auto=format&fit=crop" },
];

export const VALUES = [
  { title: "Jednoduché objednání", desc: "Pošlete fotku nebo nám zavolejte — zbytek je na nás.", icon: "Zap" },
  { title: "Posudek zdarma", desc: "Vždy vidíte cenu předem. Žádné překvapení.", icon: "Sparkles" },
  { title: "Transparentní ceny", desc: "Bez skrytých poplatků. Co řekneme, to platí.", icon: "Shield" },
];

export const HOW = [
  { n: "01", title: "Pošlete fotku", desc: "Nebo nám zavoláte. Stačí 30 vteřin." },
  { n: "02", title: "Posudek zdarma", desc: "Do 24 hodin víte cenu i termín." },
  { n: "03", title: "Smyjeme to", desc: "Přijedeme, uklidíme po sobě, hotovo." },
];
