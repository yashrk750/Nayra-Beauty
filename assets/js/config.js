/* ============================================================
   NAYRA BEAUTY — SITE CONFIG
   Shop details live here. The header, footer, hours, map,
   policies, and WhatsApp links all read this file.
   ============================================================ */

const STORE = {
  name: "Nayra Beauty",
  tagline: "A Complete Cosmetics, Imitation Jewellery and Purse Shop",
  description: "Nayra Beauty, Kamothe, Navi Mumbai — bangles, purses and bags, imitation jewellery, cosmetics and hair accessories. Message us on WhatsApp or visit the shop.",
  city: "Kamothe, Navi Mumbai, Maharashtra",
  address: "Shop no. 14, Vaikunth CHS, Sector-19, Kamothe",
  /* Directions / open in Google Maps — official Nayra Beauty place pin. */
  mapsUrl: "https://www.google.com/maps/place/Nayra+Beauty/@19.0145895,73.0918636,17z/data=!4m6!3m5!1s0x3be7e97f14edec9f:0x11e42b15ca9ecdda!8m2!3d19.0145895!4d73.0918636!16s%2Fg%2F11nqfkfvc8",
  /* Embedded map on the Visit page — same place pin (not a plain address search). */
  mapsEmbedUrl: "https://www.google.com/maps?q=Nayra+Beauty&ll=19.0145895,73.0918636&z=17&output=embed",
  /* Live site address, no trailing slash. Used later for link previews. */
  publicSiteUrl: "https://nayra-beauty-shop.vercel.app",
  /* Absolute https URL of a shop photo for WhatsApp and Facebook previews. */
  shareImageUrl: "https://nayra-beauty-shop.vercel.app/assets/img/share.jpg",
  phoneDisplay: "+91 81083 54298",
  whatsappNumber: "918108354298",
  callNumber: "+918108354298",
  email: "",
  instagram: "https://www.instagram.com/_nayra_beauty_/",
  hours: [
    { day: "Monday – Sunday", time: "9:30 AM – 11:00 PM" },
  ],
  replyLine: "Drop by the shop or say hello on WhatsApp — we usually reply within the hour.",
  exchangeDays: 3,
  payments: "We currently accept cash and UPI in store. Ask us about payment options for delivery orders.",
  policies: [
    { label: "Cosmetics", text: "For hygiene reasons, opened cosmetics cannot be exchanged or returned." },
    { label: "Sale items", text: "Items marked as an offer are final sale unless faulty." },
    { label: "Custom sets", text: "Bangle sets resized or made to a custom colour combination cannot be exchanged." },
  ],
  /* Optional backup. The published CSV below is what the site reads first. */
  catalogueJsonUrl: "https://script.google.com/macros/s/AKfycbydCeyn2y_MhJijufTBktannIrVd_vdPk35gumzs7z0JVumR6oBl1MYKkdWjpXKRbeaSg/exec",
  /* Live sheet export. The old "publish to the web" link was keeping an older copy of the photos. */
  catalogueSheetCsvUrl: "https://docs.google.com/spreadsheets/d/1k0NqmwBr2Q-lW2UANtf0J51CQFW3ZBYmXwSx1k_NY9c/gviz/tq?tqx=out:csv&gid=1027931925",
  catalogueCacheMinutes: 5,
};

function waLink(message) {
  const base = `https://wa.me/${STORE.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

function absoluteUrl(src) {
  if (!src) return "";
  try { return new URL(src, location.href).href; } catch (e) { return src; }
}

function waLinkForProduct(product, photoUrl) {
  const label = product.categoryLabel || categoryLabel(product.category);
  let msg = `Hi Nayra Beauty! I'd like to ask about "${product.name}" (${label}). Is it available, and what's the price?`;
  if (photoUrl) msg += `\n\nPhoto: ${absoluteUrl(photoUrl)}`;
  return waLink(msg);
}

function waLinkForReserve(product, photoUrl) {
  const label = product.categoryLabel || categoryLabel(product.category);
  let msg = `Hi Nayra Beauty! I'd like to reserve "${product.name}" (${label}). Could you hold it for me?`;
  if (photoUrl) msg += `\n\nPhoto: ${absoluteUrl(photoUrl)}`;
  return waLink(msg);
}

function mapsEmbedSrc() {
  if (STORE.mapsEmbedUrl) return STORE.mapsEmbedUrl;
  /* Prefer the official place pin from mapsUrl when no embed URL is set. */
  const place = String(STORE.mapsUrl || "").match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (place) {
    return `https://www.google.com/maps?q=Nayra+Beauty&ll=${place[1]},${place[2]}&z=17&output=embed`;
  }
  const query = typeof fullAddress === "function" ? fullAddress() : `${STORE.address}, ${STORE.city}`;
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}
