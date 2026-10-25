/* ============================================================
   NAYRA BEAUTY — SITE CONFIG
   Edit this file to update store details, the WhatsApp number,
   and (optionally) point the catalogue at a live Google Sheet.
   No other file needs to change for these details to update
   everywhere on the site.
   ============================================================ */

const STORE = {
  name: "Nayra Beauty",
  tagline: "A Complete Cosmetics, Imitation Jewellery and Purse Shop",
  city: "Kamothe, Navi Mumbai, Maharashtra",
  address: "Shop no. 14, Vaikunth CHS, Sector-19, Kamothe",
  mapsUrl: "https://share.google/NvSkIQHywDpjZ1RBy",
  phoneDisplay: "+91 81083 54298",
  // WhatsApp number in international format, no + or spaces (used to build wa.me links)
  whatsappNumber: "918108354298",
  callNumber: "+918108354298",
  email: "",
  instagram: "https://www.instagram.com/_nayra_beauty_?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
  hours: [
    { day: "Monday – Sunday", time: "9:30 AM – 11:00 PM" },
  ],
  // Set to a published Google Sheet CSV URL to make the catalogue
  // live (File > Share > Publish to web > CSV, in Google Sheets).
  // Leave blank to use the sample catalogue in data.js.
  catalogueSheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ0IlGifk94OidOkB6CwDXt5rjCGu3ODoDkkmT51OLCIv0HfKknQmsLT4BVxDMWlYOO05dwV1woAM9k/pub?output=csv",
};

/**
 * Builds a wa.me link with a pre-filled, product-aware message.
 */
function waLink(message) {
  const base = `https://wa.me/${STORE.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

function waLinkForProduct(product) {
  const msg = `Hi Nayra Beauty! I'd like to ask about "${product.name}" (${product.categoryLabel || product.category}). Is it available?`;
  return waLink(msg);
}

function waLinkForReserve(product) {
  const msg = `Hi Nayra Beauty! I'd like to reserve "${product.name}" (${product.categoryLabel || product.category}). Could you hold it for me?`;
  return waLink(msg);
}
