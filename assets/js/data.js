/* ============================================================
   NAYRA BEAUTY — CATEGORIES AND CATALOGUE
   The Google Sheet is the live catalogue. Sample products are
   used only when the page is opened with ?demo=1.
   Photos come from links in the sheet (photos, photo, photo1…).
   The site does not guess local filenames.
   ============================================================ */

const BASE_CATEGORIES = [
  { slug: "purses-bags", label: "Purses & Bags", icon: "bag", blurb: "Everyday totes to evening clutches." },
  { slug: "bangles", label: "Bangles", icon: "ring", blurb: "Glass, metal and stone-work sets." },
  { slug: "imitation-jewellery", label: "Imitation Jewellery", icon: "ring", blurb: "Necklace sets, earrings, rings." },
  { slug: "cosmetics", label: "Cosmetics", icon: "dot", blurb: "Everyday beauty and party essentials." },
  { slug: "hair-accessories", label: "Hair Accessories", icon: "ring", blurb: "Clips, bands, bows and pins." },
  { slug: "gift-items", label: "Gift Items", icon: "dot", blurb: "Small things worth wrapping up." },
  { slug: "seasonal", label: "Seasonal Products", icon: "bag", blurb: "Festive edits that come and go." },
];

const CATEGORIES = BASE_CATEGORIES.map((category) => ({ ...category }));

const AVAILABILITY = {
  available: { label: "Available", className: "badge-available" },
  limited: { label: "Limited stock", className: "badge-limited" },
  ask: { label: "Ask for availability", className: "badge-ask" },
  soldout: { label: "Sold out", className: "badge-soldout" },
};

const ALLOWED_CATEGORIES = new Set(CATEGORIES.map((c) => c.slug));

function categoryLabel(slug) {
  const current = CATEGORIES.find((item) => item.slug === slug);
  if (current) return current.label;
  const base = BASE_CATEGORIES.find((item) => item.slug === slug);
  return base ? base.label : slug;
}

function slugifyCategory(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const lower = text.toLowerCase();
  const bySlug = BASE_CATEGORIES.find((item) => item.slug === lower);
  if (bySlug) return bySlug.slug;
  const byLabel = BASE_CATEGORIES.find((item) => item.label.toLowerCase() === lower);
  if (byLabel) return byLabel.slug;
  return lower.replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "category";
}

function labelForCategory(raw, slug) {
  const text = String(raw || "").trim();
  const base = BASE_CATEGORIES.find((item) => item.slug === slug);
  if (base && text.toLowerCase() === slug) return base.label;
  return text || (base ? base.label : slug);
}

function syncCategoriesFromRows(rows) {
  const bySlug = new Map();
  (rows || []).forEach((row) => {
    const slug = slugifyCategory(row.category);
    if (!slug || bySlug.has(slug)) return;
    const base = BASE_CATEGORIES.find((item) => item.slug === slug);
    const previous = CATEGORIES.find((item) => item.slug === slug);
    bySlug.set(slug, {
      slug,
      label: row.categoryLabel || labelForCategory(row.category, slug),
      icon: (previous && previous.icon) || (base && base.icon) || "dot",
      blurb: (base && base.blurb) || "",
      image: (previous && previous.image) || "",
    });
  });
  if (!bySlug.size) return;
  const ordered = [];
  BASE_CATEGORIES.forEach((item) => {
    if (bySlug.has(item.slug)) ordered.push(bySlug.get(item.slug));
  });
  bySlug.forEach((item, slug) => {
    if (!BASE_CATEGORIES.some((base) => base.slug === slug)) ordered.push(item);
  });
  CATEGORIES.splice(0, CATEGORIES.length, ...ordered);
  ALLOWED_CATEGORIES.clear();
  CATEGORIES.forEach((item) => ALLOWED_CATEGORIES.add(item.slug));
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

/**
 * Photo links from a sheet cell. New lines are the easy separator.
 * A comma splits only when the next piece is another http(s) link,
 * so commas inside a single Cloudinary-style URL stay intact.
 * Anything that is not an http(s) link is ignored.
 */
function splitImageLinks(value) {
  const text = String(value || "").trim();
  if (!text) return [];
  const chunks = text.split(/\n+/).flatMap((line) => line.split(/,\s*(?=https?:\/\/)/i));
  return chunks.map((part) => part.trim()).filter((part) => /^https?:\/\//i.test(part));
}

function driveFileId(url) {
  const text = String(url || "");
  const fromPath = text.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (fromPath) return fromPath[1];
  const fromQuery = text.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return fromQuery ? fromQuery[1] : "";
}

/** A Drive share link is not an image address. Turn it into one the card can show. */
function directImageUrl(url) {
  const text = String(url || "").trim();
  if (!/^https?:\/\//i.test(text)) return "";
  if (!/drive\.google\.com|docs\.google\.com\/uc/i.test(text)) return text;
  const id = driveFileId(text);
  return id ? `https://lh3.googleusercontent.com/d/${id}=w1200` : "";
}

/** Shrink Google-hosted photos for cards; keep other hosts unchanged. */
function sizedImageUrl(url, width) {
  const text = String(url || "").trim();
  if (!/^https?:\/\//i.test(text)) return "";
  const w = Math.max(120, Math.min(2400, Number(width) || 720));
  if (/googleusercontent\.com/i.test(text)) {
    if (/=[^=]*$/i.test(text)) return text.replace(/=[^=]*$/, `=w${w}`);
    return `${text.replace(/\/$/, "")}=w${w}`;
  }
  return text;
}

function productImageList(product) {
  const urls = [];
  if (product.photos) urls.push(...splitImageLinks(product.photos));
  ["photo", "photo1", "photo2", "photo3", "photo4", "photo5"].forEach((key) => {
    if (product[key]) urls.push(...splitImageLinks(product[key]));
  });
  const unique = [...new Set(urls.map(directImageUrl).filter(Boolean))];
  const fromPhone = unique.filter((url) => /googleusercontent\.com|drive\.google\.com/i.test(url));
  const earlier = unique.filter((url) => !fromPhone.includes(url));
  return [...fromPhone, ...earlier];
}

function shopProducts(items) {
  return (items || []).filter((product) => productImageList(product).length > 0);
}

function visibleShopCategories(items) {
  const slugs = new Set(shopProducts(items).map((product) => product.category));
  return CATEGORIES.filter((category) => slugs.has(category.slug));
}

let lastCatalogueItems = [];

function rememberCatalogueItems(items) {
  lastCatalogueItems = Array.isArray(items) ? items : [];
}

function categoryImageList(category) {
  return category.image ? splitImageLinks(category.image) : [];
}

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
        if (src[i + 1] === '"') { cur += '"'; i++; }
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

  const nonEmptyRows = rows.filter((cells) => cells.some((cell) => cell !== ""));
  if (!nonEmptyRows.length) return [];
  const headers = nonEmptyRows.shift().map((header) => header.toLowerCase().trim());
  return nonEmptyRows.map((cells) => {
    const obj = {};
    headers.forEach((header, index) => { obj[header] = (cells[index] || "").trim(); });
    return obj;
  });
}

function normalizeItem(row) {
  const item = {};
  Object.keys(row || {}).forEach((key) => {
    item[key] = String(row[key] ?? "").trim();
  });
  if (!AVAILABILITY[item.availability]) item.availability = "ask";
  const rawCategory = item.category;
  const slug = slugifyCategory(rawCategory);
  if (slug) {
    item.category = slug;
    item.categoryLabel = item.categoryLabel || labelForCategory(rawCategory, slug);
  }
  return item;
}

function rowsLookValid(rows) {
  return rows.some((row) => row.name && (row.category || row.id));
}

const CACHE_KEY = "nayra_catalogue_cache_v7";

function catalogueSourceId() {
  return `${STORE.catalogueJsonUrl || ""}|${STORE.catalogueSheetCsvUrl || ""}`;
}

function readCatalogueCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const maxAge = (Number(STORE.catalogueCacheMinutes) || 5) * 60 * 1000;
    if (!parsed || parsed.source !== catalogueSourceId() || !Array.isArray(parsed.rows) || !parsed.rows.length) return null;
    if (Date.now() - parsed.savedAt > maxAge) return null;
    syncCategoriesFromRows(parsed.rows.map(normalizeItem));
    applyCategoryCovers(parsed.covers);
    return parsed.rows;
  } catch (e) {
    return null;
  }
}

function writeCatalogueCache(rows, covers) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({
      source: catalogueSourceId(),
      savedAt: Date.now(),
      rows,
      covers: covers || {},
    }));
  } catch (e) { /* private mode and full storage can refuse */ }
}

function applyCategoryCovers(covers) {
  if (!covers || typeof covers !== "object") return;
  CATEGORIES.forEach((category) => {
    const image = String(covers[category.slug] || "").trim();
    if (/^https?:\/\//i.test(image)) category.image = image;
  });
}

async function fetchJsonFeed(url) {
  const data = JSON.parse(await fetchCatalogueText(url));
  const rows = payloadToRows(data).map(normalizeItem).filter((row) => row.name);
  const covers = data && data.covers && typeof data.covers === "object" ? data.covers : {};
  return { rows: rowsLookValid(rows) ? rows : [], covers };
}

async function fetchCatalogueText(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Catalogue request failed (${res.status})`);
  return res.text();
}

function payloadToRows(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) {
    if (Array.isArray(data.warnings)) {
      data.warnings.forEach((warning) => console.warn(warning));
    }
    return data.items;
  }
  return [];
}

async function fetchCatalogueRows(url, kind) {
  const text = await fetchCatalogueText(url);
  const parsed = kind === "json" ? payloadToRows(JSON.parse(text)) : parseCsv(text);
  const rows = parsed.map(normalizeItem).filter((row) => row.name);
  return rowsLookValid(rows) ? rows : [];
}

let cataloguePromise = null;

/**
 * Resolves to { items, status }.
 * status is "demo", "cached", "live", or "error".
 * Sample products are never shown when the live sheet fails.
 */
function loadCatalogue() {
  if (!cataloguePromise) cataloguePromise = loadCatalogueOnce();
  return cataloguePromise;
}

async function loadCatalogueOnce() {
  const params = new URLSearchParams(location.search);
  if (params.get("demo") === "1") {
    const items = CATALOGUE_DEMO.map(normalizeItem);
    rememberCatalogueItems(items);
    return { items, status: "demo" };
  }
  if (params.get("fresh") === "1") {
    try { sessionStorage.removeItem(CACHE_KEY); } catch (e) { /* ignore */ }
  }

  const [csvRows, jsonFeed] = await Promise.all([
    STORE.catalogueSheetCsvUrl
      ? fetchCatalogueRows(STORE.catalogueSheetCsvUrl, "csv").catch((error) => {
          console.warn("Could not load catalogue from csv:", error);
          return [];
        })
      : Promise.resolve([]),
    STORE.catalogueJsonUrl
      ? fetchJsonFeed(STORE.catalogueJsonUrl).catch((error) => {
          console.warn("Could not load catalogue from json:", error);
          return { rows: [], covers: {} };
        })
      : Promise.resolve({ rows: [], covers: {} }),
  ]);
  const rows = csvRows.length ? mergeCataloguePhotos(csvRows, jsonFeed.rows) : jsonFeed.rows;
  if (rows.length) {
    syncCategoriesFromRows(rows);
    applyCategoryCovers(jsonFeed.covers);
    writeCatalogueCache(rows, jsonFeed.covers);
    rememberCatalogueItems(rows);
    return { items: rows, status: "live" };
  }
  const cached = readCatalogueCache();
  if (cached && cached.length) {
    const items = cached.map(normalizeItem);
    rememberCatalogueItems(items);
    return { items, status: "cached" };
  }
  rememberCatalogueItems([]);
  return { items: [], status: "error" };
}

/** Keep the sheet rows, and add photos the Apps Script found in the Drive folder. */
function mergeCataloguePhotos(rows, extras) {
  if (!extras || !extras.length) return rows;
  const byId = new Map(extras.filter((row) => row.id).map((row) => [String(row.id).trim(), row]));
  return rows.map((row) => {
    const extra = byId.get(String(row.id || "").trim());
    if (!extra || !extra.photos) return row;
    if (!row.photos) return { ...row, photos: extra.photos };
    if (row.photos.includes(extra.photos)) return row;
    return { ...row, photos: `${row.photos}\n${extra.photos}` };
  });
}
