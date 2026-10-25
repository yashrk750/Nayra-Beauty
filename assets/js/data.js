/* ============================================================
   NAYRA BEAUTY — CATALOGUE DATA
   ============================================================
   PERMANENT CATEGORIES are defined once, here, and drive the
   nav, the homepage tiles and every category page.

   PHOTOS: each product/category can show several photos. The site looks for:
     assets/img/<category-slug>/<id>-1.jpg, -2.jpg, … (up to 5, product)
     assets/img/<category-slug>/cover-1.jpg, -2.jpg, … (up to 5, category)
   Only have one photo? Just add "-1", e.g. B001-1.jpg — no need for more.
   Just drop numbered .jpg files with those names into the matching
   folder inside assets/img/ and they appear automatically —
   no code changes needed. Until a photo exists, a simple navy
   icon placeholder is shown instead, so the site never looks broken.

   THE CATALOGUE (the CATALOGUE_DEMO array below) is sample data
   so the site works out of the box. To make it truly editable:

   OPTION A — Google Sheet (recommended, no republishing needed)
   1. Create a Sheet with these exact column headers:
      id, name, category, availability, tags, note
      - category must match a "slug" from CATEGORIES below
      - availability must be one of:
        available | limited | ask | soldout
      - tags is comma-separated, e.g.  new,offer,seasonal
   2. File > Share > Publish to web > select the sheet > CSV.
   3. Paste that URL into STORE.catalogueSheetCsvUrl in config.js.
   The site will fetch and render it live — the owner only ever
   edits the spreadsheet.

   OPTION B — quick local edits
   Use admin.html on this site, which edits a copy of the
   catalogue stored in the browser (localStorage). Good for
   testing; for the real store, Option A is more durable.
   ============================================================ */

const CATEGORIES = [
  { slug: "purses-bags", label: "Purses & Bags", icon: "bag", blurb: "Everyday totes to evening clutches." },
  { slug: "bangles", label: "Bangles", icon: "ring", blurb: "Glass, metal and stone-work sets." },
  { slug: "imitation-jewellery", label: "Imitation Jewellery", icon: "ring", blurb: "Necklace sets, earrings, rings." },
  { slug: "cosmetics", label: "Cosmetics", icon: "dot", blurb: "Everyday beauty and party essentials." },
  { slug: "hair-accessories", label: "Hair Accessories", icon: "ring", blurb: "Clips, bands, bows and pins." },
  { slug: "gift-items", label: "Gift Items", icon: "dot", blurb: "Small things worth wrapping up." },
  { slug: "seasonal", label: "Seasonal Products", icon: "bag", blurb: "Festive edits that come and go." },
];

const AVAILABILITY = {
  available: { label: "Available", className: "badge-available" },
  limited: { label: "Limited stock", className: "badge-limited" },
  ask: { label: "Ask for availability", className: "badge-ask" },
  soldout: { label: "Sold out", className: "badge-soldout" },
};

function categoryLabel(slug) {
  const c = CATEGORIES.find((c) => c.slug === slug);
  return c ? c.label : slug;
}

/* How many local numbered photos to look for, per product/category (e.g. P002-1.jpg … P002-5.jpg) */
const MAX_GALLERY_IMAGES = 5;

/**
 * Returns the list of image URLs to try for a product, in priority order:
 * 1. A "photos" column from the Sheet (comma-separated list of direct links)
 * 2. A "photo" column from the Sheet (single link, kept for older sheets)
 * 3. Local numbered files: assets/img/<category>/<id>-1.jpg, -2.jpg, …
 * 4. A single legacy local file: assets/img/<category>/<id>.jpg
 * Whichever candidates fail to load are simply skipped — no code changes needed.
 */
function productImageCandidates(p) {
  if (p.photos && p.photos.trim()) {
    return splitImageLinks(p.photos);
  }
  if (p.photo && p.photo.trim()) {
    return [p.photo.trim()];
  }
  const list = [];
  for (let i = 1; i <= MAX_GALLERY_IMAGES; i++) list.push(`assets/img/${p.category}/${p.id}-${i}.jpg`);
  list.push(`assets/img/${p.category}/${p.id}.jpg`);
  return list;
}

/**
 * Splits a "photos" cell into individual links. Some image hosts (like
 * Cloudinary) put commas INSIDE a single link's own address — e.g.
 * ".../upload/q_auto:best,f_jpg/...". A plain split(",") would wrongly
 * break that one link into two broken fragments. Instead, this only
 * splits on a comma that is actually followed by the start of the next
 * link (http:// or https://), so commas inside a link are left alone.
 */
function splitImageLinks(value) {
  return value
    .split(/,\s*(?=https?:\/\/)/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Same idea for a category tile's photo(s): assets/img/<slug>/cover-1.jpg,
 * -2.jpg, … or a single legacy assets/img/<slug>/cover.jpg.
 */
function categoryImageCandidates(slug) {
  const list = [];
  for (let i = 1; i <= MAX_GALLERY_IMAGES; i++) list.push(`assets/img/${slug}/cover-${i}.jpg`);
  list.push(`assets/img/${slug}/cover.jpg`);
  return list;
}

/* Sample catalogue — replace via Google Sheet or admin.html. No prices —
   customers ask on WhatsApp for current price and availability. */
const CATALOGUE_DEMO = [
  { id: "P001", name: "Quilted Sling Bag", category: "purses-bags", availability: "available", tags: "new", note: "Tan, black, wine" },
  { id: "P002", name: "Woven Straw Tote", category: "purses-bags", availability: "limited", tags: "seasonal", note: "Summer edit" },
  { id: "P003", name: "Structured Office Handbag", category: "purses-bags", availability: "available", tags: "", note: "3 colours" },
  { id: "P004", name: "Beaded Party Clutch", category: "purses-bags", availability: "ask", tags: "offer", note: "" },

  { id: "B001", name: "Meenakari Bangle Set", category: "bangles", availability: "available", tags: "", note: "Red-gold, green-gold" },
  { id: "B002", name: "Glass Bangle Set", category: "bangles", availability: "available", tags: "offer", note: "Festive colours" },
  { id: "B003", name: "Kada Pair, Oxidised", category: "bangles", availability: "limited", tags: "new", note: "" },
  { id: "B004", name: "Pearl-drop Bangle Set", category: "bangles", availability: "ask", tags: "", note: "" },

  { id: "J001", name: "Kundan Necklace Set", category: "imitation-jewellery", availability: "limited", tags: "new", note: "Bridal edit" },
  { id: "J002", name: "Jhumka Earrings, Pearl", category: "imitation-jewellery", availability: "available", tags: "", note: "" },
  { id: "J003", name: "Layered Chain Set", category: "imitation-jewellery", availability: "available", tags: "offer", note: "" },
  { id: "J004", name: "Temple Jewellery Set", category: "imitation-jewellery", availability: "ask", tags: "seasonal", note: "Festive" },

  { id: "C001", name: "Matte Lipstick Set", category: "cosmetics", availability: "available", tags: "", note: "" },
  { id: "C002", name: "Kajal & Kohl Duo", category: "cosmetics", availability: "available", tags: "", note: "" },
  { id: "C003", name: "Festive Bindi Sheet Set", category: "cosmetics", availability: "available", tags: "seasonal", note: "" },
  { id: "C004", name: "Compact & Blush Combo", category: "cosmetics", availability: "limited", tags: "offer", note: "" },

  { id: "H001", name: "Pearl Hair Clip Set", category: "hair-accessories", availability: "available", tags: "new", note: "" },
  { id: "H002", name: "Satin Scrunchie Pack", category: "hair-accessories", availability: "available", tags: "", note: "" },
  { id: "H003", name: "Bridal Hair Pin Set", category: "hair-accessories", availability: "ask", tags: "seasonal", note: "" },
  { id: "H004", name: "Kids Bow Clip Pack", category: "hair-accessories", availability: "available", tags: "", note: "" },

  { id: "G001", name: "Potli Gift Pouch, Small", category: "gift-items", availability: "available", tags: "", note: "" },
  { id: "G002", name: "Diya Set, Hand-painted", category: "gift-items", availability: "limited", tags: "seasonal", note: "Diwali edit" },
  { id: "G003", name: "Trinket Box, Mirror-work", category: "gift-items", availability: "available", tags: "new", note: "" },

  { id: "S001", name: "Rakhi Set, Assorted", category: "seasonal", availability: "limited", tags: "seasonal,offer", note: "Raksha Bandhan" },
  { id: "S002", name: "Diwali Torans & Décor", category: "seasonal", availability: "ask", tags: "seasonal", note: "" },
  { id: "S003", name: "Karva Chauth Thali Set", category: "seasonal", availability: "soldout", tags: "seasonal", note: "Restocking soon" },
];

const LOCAL_KEY = "nayra_catalogue_override_v2";

/**
 * A real CSV parser (character-by-character), not a line-split one.
 * This correctly handles cells that contain commas, quotes, or even
 * accidental line breaks inside them — which a naive "split by line
 * first" parser would corrupt for every row that follows.
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  const src = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cur += '"'; i++; } // escaped quote
        else inQuotes = false;
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"') { inQuotes = true; continue; }
    if (ch === ",") { row.push(cur.trim()); cur = ""; continue; }
    if (ch === "\n") { row.push(cur.trim()); rows.push(row); row = []; cur = ""; continue; }
    cur += ch;
  }
  if (cur.length || row.length) { row.push(cur.trim()); rows.push(row); }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell !== ""));
  if (!nonEmptyRows.length) return [];
  const headers = nonEmptyRows.shift().map((h) => h.toLowerCase().trim());
  return nonEmptyRows.map((r) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = (r[i] || "").trim()));
    return obj;
  });
}

/**
 * Loads the catalogue in priority order:
 * 1. Live Google Sheet (if configured)
 * 2. Local edits saved via admin.html
 * 3. Bundled demo data
 */
async function loadCatalogue() {
  if (STORE.catalogueSheetCsvUrl) {
    try {
      const res = await fetch(STORE.catalogueSheetCsvUrl, { cache: "no-store" });
      if (res.ok) {
        const rows = parseCsv(await res.text());
        if (rows.length) return rows;
      }
    } catch (e) {
      console.warn("Could not load live catalogue, falling back:", e);
    }
  }
  const saved = localStorage.getItem(LOCAL_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (e) { /* ignore */ }
  }
  return CATALOGUE_DEMO;
}

function saveLocalCatalogue(items) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
}

function resetLocalCatalogue() {
  localStorage.removeItem(LOCAL_KEY);
}
