/* ============================================================
   NAYRA BEAUTY — catalogue widget (v3: photo galleries + lightbox)
   Renders category tiles, featured strips, and the filterable
   product grid used on category.html. Reads from loadCatalogue()
   in data.js, which resolves Google Sheet -> local edits -> demo.

   Each product/category can show MULTIPLE photos:
   - Hovering a card cycles through its photos automatically.
   - Clicking a product photo opens a full-size lightbox where the
     visitor can scroll through every photo and tap "Ask on WhatsApp"
     — which includes a link to the exact photo they're looking at.
   ============================================================ */

function icon(kind, color) {
  const c = color || "#FFFFFF";
  if (kind === "ring") {
    return `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="15" fill="none" stroke="${c}" stroke-width="4"/></svg>`;
  }
  if (kind === "bag") {
    return `<svg viewBox="0 0 44 44"><path d="M10 16h24l-2 22H12L10 16Z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M16 16v-3a6 6 0 0 1 12 0v3" fill="none" stroke="${c}" stroke-width="3"/></svg>`;
  }
  return `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="8" fill="${c}"/></svg>`;
}

/* ---------------------------------------------------------------
   Gallery: a stack of candidate photos inside one card. Any photo
   that fails to load is simply removed, so only real photos remain.
   --------------------------------------------------------------- */
const GalleryState = new Map(); // galleryId -> { imgs: [HTMLImageElement], index, timer }

function galleryHtml(galleryId, candidates, iconKind, alt) {
  const fallback = `<span class="fallback">${icon(iconKind, "rgba(255,255,255,0.55)")}</span>`;
  const slides = candidates
    .map(
      (src, i) =>
        `<img class="gallery-slide" data-slide="${i}" src="${src}" alt="${alt}" loading="lazy" onload="galSlideLoaded(this)" onerror="this.remove()">`
    )
    .join("");
  return `<div class="gallery" data-gallery-id="${galleryId}">${fallback}${slides}<div class="gallery-dots"></div></div>`;
}

/* Phones/tablets have no hover, so galleries there auto-play once loaded
   instead of waiting for a mouseover that will never come. */
const isTouchDevice = window.matchMedia("(hover: none)").matches;

function galSlideLoaded(imgEl) {
  const galEl = imgEl.closest(".gallery");
  if (!galEl) return;
  const id = galEl.dataset.galleryId;
  let st = GalleryState.get(id);
  if (!st) { st = { imgs: [], index: 0, timer: null }; GalleryState.set(id, st); }
  if (!st.imgs.includes(imgEl)) st.imgs.push(imgEl);
  st.imgs.sort((a, b) => Number(a.dataset.slide) - Number(b.dataset.slide));
  if (st.imgs.length === 1) imgEl.classList.add("is-active");
  renderGalleryDots(id);
  if (isTouchDevice && st.imgs.length > 1 && !st.timer) {
    startGalleryHover(id);
  }
}

function renderGalleryDots(id) {
  const st = GalleryState.get(id);
  const dotsEl = document.querySelector(`.gallery[data-gallery-id="${CSS.escape(id)}"] .gallery-dots`);
  if (!dotsEl || !st) return;
  dotsEl.innerHTML = st.imgs.length > 1
    ? st.imgs.map((_, i) => `<span class="dot ${i === st.index ? "is-active" : ""}"></span>`).join("")
    : "";
}

function showGallerySlide(id, index) {
  const st = GalleryState.get(id);
  if (!st || !st.imgs.length) return;
  const next = ((index % st.imgs.length) + st.imgs.length) % st.imgs.length;
  st.imgs.forEach((img, i) => img.classList.toggle("is-active", i === next));
  st.index = next;
  renderGalleryDots(id);
}

function startGalleryHover(id) {
  const st = GalleryState.get(id);
  if (!st || st.imgs.length <= 1) return;
  stopGalleryHover(id);
  st.timer = setInterval(() => showGallerySlide(id, st.index + 1), 900);
}
function stopGalleryHover(id) {
  const st = GalleryState.get(id);
  if (st && st.timer) { clearInterval(st.timer); st.timer = null; }
}

document.addEventListener("mouseover", (e) => {
  const gal = e.target.closest(".gallery");
  if (gal && gal.dataset.hovering !== "1") {
    gal.dataset.hovering = "1";
    startGalleryHover(gal.dataset.galleryId);
  }
});
document.addEventListener("mouseout", (e) => {
  if (isTouchDevice) return; // keep auto-play running on phones/tablets
  const gal = e.target.closest(".gallery");
  if (gal && (!e.relatedTarget || !gal.contains(e.relatedTarget))) {
    delete gal.dataset.hovering;
    stopGalleryHover(gal.dataset.galleryId);
    showGallerySlide(gal.dataset.galleryId, 0);
  }
});

/* ---------------------------------------------------------------
   Lightbox: full-size photo scroller + "Ask on WhatsApp" with photo
   --------------------------------------------------------------- */
let lightboxState = { images: [], index: 0, product: null };

function ensureLightbox() {
  if (document.getElementById("lightbox")) return;
  const div = document.createElement("div");
  div.id = "lightbox";
  div.className = "lightbox-overlay";
  div.innerHTML = `
    <div class="lightbox-content">
      <button type="button" class="lightbox-close" aria-label="Close">&times;</button>
      <button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous photo">&larr;</button>
      <img class="lightbox-img" id="lightboxImg" alt="">
      <button type="button" class="lightbox-nav lightbox-next" aria-label="Next photo">&rarr;</button>
      <div class="lightbox-footer">
        <div class="lightbox-heading">
          <h3 id="lightboxTitle"></h3>
          <span class="badge" id="lightboxBadge"></span>
        </div>
        <p class="lightbox-hint">Scroll to the exact photo, then choose an action</p>
        <div class="lightbox-dots" id="lightboxDots"></div>
        <div class="lightbox-actions">
          <a class="btn btn-whatsapp btn-sm" id="lightboxWa" target="_blank" rel="noopener">Ask on WhatsApp</a>
          <a class="btn btn-outline btn-sm" id="lightboxReserve" target="_blank" rel="noopener">Reserve</a>
        </div>
      </div>
    </div>`;
  document.body.appendChild(div);
  div.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
  div.querySelector(".lightbox-prev").addEventListener("click", () => lightboxShow(lightboxState.index - 1));
  div.querySelector(".lightbox-next").addEventListener("click", () => lightboxShow(lightboxState.index + 1));
  div.addEventListener("click", (e) => { if (e.target === div) closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (!div.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") lightboxShow(lightboxState.index - 1);
    if (e.key === "ArrowRight") lightboxShow(lightboxState.index + 1);
  });
  // basic swipe support
  let touchX = null;
  div.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; });
  div.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) lightboxShow(lightboxState.index + (dx < 0 ? 1 : -1));
    touchX = null;
  });
}

function openLightbox(product, images, startIndex, intent) {
  if (!images.length) return;
  ensureLightbox();
  lightboxState = { images, index: startIndex || 0, product };
  document.getElementById("lightboxTitle").textContent = product.name;
  const av = AVAILABILITY[product.availability] || AVAILABILITY.ask;
  const badge = document.getElementById("lightboxBadge");
  badge.textContent = av.label;
  badge.className = `badge ${av.className}`;
  lightboxShow(lightboxState.index);
  document.getElementById("lightboxWa").classList.toggle("is-suggested", intent !== "reserve");
  document.getElementById("lightboxReserve").classList.toggle("is-suggested", intent === "reserve");
  document.getElementById("lightbox").classList.add("is-open");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  const el = document.getElementById("lightbox");
  if (el) el.classList.remove("is-open");
  document.body.style.overflow = "";
}

function lightboxShow(index) {
  const st = lightboxState;
  if (!st.images.length) return;
  st.index = ((index % st.images.length) + st.images.length) % st.images.length;
  const src = st.images[st.index];
  document.getElementById("lightboxImg").src = src;
  document.getElementById("lightboxDots").innerHTML = st.images
    .map((_, i) => `<span class="dot ${i === st.index ? "is-active" : ""}"></span>`)
    .join("");
  const p = st.product;
  let absoluteSrc = src;
  try { absoluteSrc = new URL(src, location.href).href; } catch (e) { /* leave relative if it fails */ }
  const askMsg = `Hi Nayra Beauty! I'd like to ask about "${p.name}" (${categoryLabel(p.category)}). Is it available, and what's the price?\n\nPhoto: ${absoluteSrc}`;
  const reserveMsg = `Hi Nayra Beauty! I'd like to reserve "${p.name}" (${categoryLabel(p.category)}). Could you hold it for me?\n\nPhoto: ${absoluteSrc}`;
  document.getElementById("lightboxWa").href = waLink(askMsg);
  document.getElementById("lightboxReserve").href = waLink(reserveMsg);
}

document.addEventListener("click", (e) => {
  const media = e.target.closest(".product-media[data-product]");
  if (!media) return;
  let product;
  try { product = JSON.parse(media.dataset.product); } catch (err) { return; }
  const galEl = media.querySelector(".gallery");
  const st = galEl ? GalleryState.get(galEl.dataset.galleryId) : null;
  if (!st || !st.imgs.length) return; // nothing to zoom into yet
  const images = st.imgs.map((img) => img.src);
  openLightbox(product, images, st.index);
});

document.addEventListener("click", (e) => {
  const btn = e.target.closest(".js-open-photo-picker");
  if (!btn) return;
  const card = btn.closest(".product-card");
  const media = card ? card.querySelector(".product-media[data-product]") : null;
  let product;
  try { product = media ? JSON.parse(media.dataset.product) : null; } catch (err) { product = null; }
  const galEl = media ? media.querySelector(".gallery") : null;
  const st = galEl ? GalleryState.get(galEl.dataset.galleryId) : null;
  const images = st && st.imgs.length ? st.imgs.map((img) => img.src) : [];
  if (product && images.length) {
    // Real photos exist — make the visitor pick the exact one before messaging.
    openLightbox(product, images, st.index, btn.dataset.intent);
  } else {
    // No photo to choose from yet — send the plain message as before.
    window.open(btn.dataset.fallbackHref, "_blank", "noopener");
  }
});

/* ---------------------------------------------------------------
   Category tiles / product cards / grid
   --------------------------------------------------------------- */
function renderCategoryTiles(targetId) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.innerHTML = CATEGORIES.map(
    (c) => `
    <a class="cat-card" href="category.html?cat=${c.slug}">
      <div class="cat-photo">${galleryHtml(`gal-cat-${c.slug}`, categoryImageCandidates(c.slug), c.icon, c.label)}</div>
      <div class="cat-body">
        <h3>${c.label}</h3>
        <p>${c.blurb}</p>
        <span class="go">Browse →</span>
      </div>
    </a>`
  ).join("");
}

function productCardHtml(p) {
  const av = AVAILABILITY[p.availability] || AVAILABILITY.ask;
  const cat = CATEGORIES.find((c) => c.slug === p.category);
  const iconKind = cat ? cat.icon : "dot";
  const tags = (p.tags || "").split(",").map((t) => t.trim()).filter(Boolean);
  const badgeTag = tags.includes("new") ? "New" : tags.includes("offer") ? "Offer" : tags.includes("seasonal") ? "Seasonal" : "";
  const galleryId = `gal-${p.id}`;
  const productMeta = JSON.stringify({ id: p.id, name: p.name, category: p.category, availability: p.availability }).replace(/"/g, "&quot;");
  return `
    <article class="product-card">
      <div class="product-media" data-product="${productMeta}">
        ${badgeTag ? `<span class="product-tag">${badgeTag}</span>` : ""}
        ${galleryHtml(galleryId, productImageCandidates(p), iconKind, p.name)}
        <span class="gallery-hint">Tap to view</span>
      </div>
      <div class="product-body">
        <h3>${p.name}</h3>
        <div class="product-meta">
          <span class="badge ${av.className}">${av.label}</span>
        </div>
        ${p.note ? `<p class="product-note">${p.note}</p>` : ""}
        <div class="product-actions">
          <button type="button" class="btn btn-primary btn-sm js-open-photo-picker" data-intent="ask" data-fallback-href="${waLinkForProduct({ ...p, categoryLabel: categoryLabel(p.category) })}">Ask on WhatsApp</button>
          <button type="button" class="btn btn-outline btn-sm js-open-photo-picker" data-intent="reserve" data-fallback-href="${waLinkForReserve({ ...p, categoryLabel: categoryLabel(p.category) })}">Reserve</button>
        </div>
      </div>
    </article>`;
}

/**
 * Renders a grid of featured products (e.g. New Arrivals / Offers on the homepage).
 */
async function renderFeatured(targetId, { tag, limit = 4 } = {}) {
  const el = document.getElementById(targetId);
  if (!el) return;
  const items = await loadCatalogue();
  const filtered = items.filter((p) => !tag || (p.tags || "").split(",").map((t) => t.trim()).includes(tag));
  const list = (filtered.length ? filtered : items).slice(0, limit);
  el.innerHTML = list.map(productCardHtml).join("") || `<p class="empty-state">Nothing to show yet — check back soon.</p>`;
}

/**
 * Full filterable + searchable catalogue grid, used on category.html.
 */
async function initCatalogueGrid({ gridId, filterBarId, searchId, resultCountId }) {
  const grid = document.getElementById(gridId);
  const bar = document.getElementById(filterBarId);
  const search = document.getElementById(searchId);
  const count = document.getElementById(resultCountId);
  const all = await loadCatalogue();

  const params = new URLSearchParams(location.search);
  let activeCat = params.get("cat") || "all";
  const activeTag = params.get("tag") || "";

  if (bar) {
    const chips = [{ slug: "all", label: "All Products" }, ...CATEGORIES].map(
      (c) => `<button class="chip ${c.slug === activeCat ? "is-active" : ""}" data-slug="${c.slug}">${c.label}</button>`
    );
    bar.innerHTML = chips.join("");
    bar.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      activeCat = btn.dataset.slug;
      [...bar.children].forEach((c) => c.classList.toggle("is-active", c === btn));
      const url = new URL(location.href);
      if (activeCat === "all") url.searchParams.delete("cat");
      else url.searchParams.set("cat", activeCat);
      history.replaceState(null, "", url);
      draw();
    });
  }

  if (search) search.addEventListener("input", draw);

  function draw() {
    const q = (search?.value || "").toLowerCase().trim();
    const items = all.filter((p) => {
      const matchesCat = activeCat === "all" || p.category === activeCat;
      const matchesQ = !q || p.name.toLowerCase().includes(q) || (p.note || "").toLowerCase().includes(q);
      const matchesTag = !activeTag || (p.tags || "").split(",").map((t) => t.trim()).includes(activeTag);
      return matchesCat && matchesQ && matchesTag;
    });
    grid.innerHTML = items.map(productCardHtml).join("") ||
      `<div class="empty-state">
         <p>No products match that yet.</p>
         <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${waLink("Hi Nayra Beauty! I'm looking for something specific — could you help?")}">Ask us on WhatsApp</a>
       </div>`;
    if (count) count.textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;
  }

  draw();
  return { setCategory: (slug) => { activeCat = slug; draw(); } };
}
