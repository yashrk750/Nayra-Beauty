/* ============================================================
   NAYRA BEAUTY — catalogue cards, filters, and photo viewer
   Photos scroll sideways. Ask and Reserve message WhatsApp
   with the photo currently in view. Tapping the photo opens
   a dialog for a closer look.
   ============================================================ */

function icon(kind, color) {
  const paint = color || "#FFFFFF";
  if (kind === "ring") {
    return `<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="15" fill="none" stroke="${paint}" stroke-width="4"/></svg>`;
  }
  if (kind === "bag") {
    return `<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M10 16h24l-2 22H12L10 16Z" fill="none" stroke="${paint}" stroke-width="3" stroke-linejoin="round"/><path d="M16 16v-3a6 6 0 0 1 12 0v3" fill="none" stroke="${paint}" stroke-width="3"/></svg>`;
  }
  return `<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="8" fill="${paint}"/></svg>`;
}

function chevron(direction) {
  const path = direction === "next" ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6";
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${path}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function shareIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="18" cy="5" r="2.35" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.35" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.35" stroke="currentColor" stroke-width="1.8"/><path d="M8.35 10.85 15.65 6.75M8.35 13.15l7.3 4.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
}

function productShareUrl(product) {
  const base = String((typeof STORE !== "undefined" && STORE.publicSiteUrl) || location.origin).replace(/\/$/, "");
  const params = new URLSearchParams();
  if (product.category) params.set("cat", product.category);
  if (product.id) params.set("id", product.id);
  const query = params.toString();
  return `${base}/category.html${query ? `?${query}` : ""}`;
}

function productSharePayload(product) {
  const label = categoryLabel(product.category);
  const url = productShareUrl(product);
  const title = `${product.name} — Nayra Beauty`;
  const text = `Look at "${product.name}" (${label}) from Nayra Beauty, Kamothe.\n${url}`;
  return { title, text, url };
}

function waMessageForProduct(product, intent) {
  const label = product.categoryLabel || categoryLabel(product.category);
  if (intent === "reserve") {
    return `Hi Nayra Beauty! I'd like to reserve "${product.name}" (${label}). Could you hold it for me?`;
  }
  return `Hi Nayra Beauty! I'd like to ask about "${product.name}" (${label}). Is it available, and what's the price?`;
}

function canvasToJpegFile(source, name) {
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  if (!width || !height) return Promise.reject(new Error("empty image"));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(source, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("toBlob failed"));
        return;
      }
      resolve(new File([blob], name || "nayra-product.jpg", { type: "image/jpeg" }));
    }, "image/jpeg", 0.86);
  });
}

async function productPhotoFile(photoUrl, imgEl) {
  const fileName = "nayra-product.jpg";
  const url = photoUrl || (imgEl && (imgEl.dataset.full || imgEl.currentSrc || imgEl.src)) || "";
  if (!url) return null;
  try {
    const response = await fetch(url, { mode: "cors", credentials: "omit", cache: "force-cache" });
    if (response.ok) {
      const blob = await response.blob();
      if (blob && blob.size) {
        return new File([blob], fileName, { type: blob.type || "image/jpeg" });
      }
    }
  } catch (e) { /* try image redraw */ }
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
    return await canvasToJpegFile(image, fileName);
  } catch (e) { /* last chance: already-decoded page image */ }
  if (imgEl && imgEl.complete && imgEl.naturalWidth) {
    try { return await canvasToJpegFile(imgEl, fileName); } catch (e) { /* give up */ }
  }
  return null;
}

async function shareWithPhoto({ title, text, url, photoUrl, imgEl }) {
  const file = await productPhotoFile(photoUrl, imgEl).catch(() => null);
  if (file && typeof navigator.share === "function" && typeof navigator.canShare === "function") {
    const withFile = { files: [file], title, text };
    if (navigator.canShare(withFile)) {
      await navigator.share(withFile);
      return "file";
    }
  }
  if (typeof navigator.share === "function") {
    await navigator.share({ title, text, url });
    return "link";
  }
  return null;
}

async function shareProduct(product, photoUrl, trigger, imgEl) {
  if (!product) return;
  const payload = productSharePayload(product);
  const mark = (label) => {
    if (!trigger) return;
    const previous = trigger.getAttribute("aria-label") || "Share";
    trigger.setAttribute("aria-label", label);
    trigger.classList.add("is-shared");
    window.setTimeout(() => {
      trigger.setAttribute("aria-label", previous);
      trigger.classList.remove("is-shared");
    }, 1600);
  };
  try {
    const mode = await shareWithPhoto({
      title: payload.title,
      text: payload.text,
      url: payload.url,
      photoUrl,
      imgEl,
    });
    if (mode) {
      mark(mode === "file" ? "Photo shared" : "Shared");
      return;
    }
  } catch (error) {
    if (error && error.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(`${payload.text}`);
    mark("Link copied");
  } catch (error) {
    window.prompt("Copy this link to share:", payload.url);
  }
}

async function sendProductToWhatsApp(product, photoUrl, imgEl, intent, fallbackHref) {
  const text = waMessageForProduct(product, intent);
  try {
    const file = await productPhotoFile(photoUrl, imgEl);
    if (
      file
      && typeof navigator.share === "function"
      && typeof navigator.canShare === "function"
      && navigator.canShare({ files: [file], text })
    ) {
      await navigator.share({
        files: [file],
        title: `${product.name} — Nayra Beauty`,
        text,
      });
      return;
    }
  } catch (error) {
    if (error && error.name === "AbortError") return;
  }
  const href = fallbackHref || (intent === "reserve"
    ? waLinkForReserve(product, photoUrl)
    : waLinkForProduct(product, photoUrl));
  window.open(href, "_blank", "noopener");
}

function scrollBehavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function productRecord(product) {
  return encodeURIComponent(JSON.stringify({
    id: product.id || "",
    name: product.name || "",
    category: product.category || "",
    availability: product.availability || "ask",
    note: product.note || "",
  }));
}

function readProduct(node) {
  const card = node.closest("[data-product]");
  if (!card) return null;
  try { return JSON.parse(decodeURIComponent(card.dataset.product)); } catch (e) { return null; }
}

function statusCard(kind) {
  if (kind === "loading") {
    return `<div class="status-card"><p>Loading the catalogue…</p></div>`;
  }
  if (kind === "error") {
    return `<div class="status-card">
      <h3>The catalogue is updating</h3>
      <p>We couldn't load the latest products just now. Message us and we'll tell you what's on the shelf.</p>
      <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${escapeHtml(waLink("Hi Nayra Beauty! Could you tell me what's in stock?"))}">Ask on WhatsApp</a>
    </div>`;
  }
  return `<div class="status-card">
    <h3>Nothing matches that yet</h3>
    <p>Colours and sets change often. Send us a photo or a short description and we'll look.</p>
    <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${escapeHtml(waLink("Hi Nayra Beauty! I'm looking for something specific — could you help?"))}">Ask on WhatsApp</a>
  </div>`;
}

function galleryHtml(images, label) {
  if (!images.length) return "";
  const slides = images.map((src, index) => (
    `<img src="${escapeHtml(sizedImageUrl(src, 720))}" data-full="${escapeHtml(sizedImageUrl(src, 1400))}" alt="${escapeHtml(label)}${images.length > 1 ? `, photo ${index + 1} of ${images.length}` : ""}" loading="lazy" decoding="async">`
  )).join("");
  const controls = images.length > 1 ? `
    <button type="button" class="gallery-nav is-prev" aria-label="Previous photo">${chevron("prev")}</button>
    <button type="button" class="gallery-nav is-next" aria-label="Next photo">${chevron("next")}</button>
    <div class="gallery-dots" aria-hidden="true">${images.map((_, index) => `<span class="dot${index === 0 ? " is-active" : ""}"></span>`).join("")}</div>
    <span class="gallery-hint">View</span>` : `<span class="gallery-hint">View</span>`;
  return `<div class="gallery-track" data-gallery tabindex="0" aria-label="Photos of ${escapeHtml(label)}">${slides}</div>${controls}`;
}

function setCardLinks(card, photoUrl) {
  const product = readProduct(card);
  if (!product) return;
  const ask = card.querySelector('[data-intent="ask"]');
  const reserve = card.querySelector('[data-intent="reserve"]');
  if (ask) ask.href = waLinkForProduct(product, photoUrl);
  if (reserve) reserve.href = waLinkForReserve(product, photoUrl);
}

function slideIndex(track) {
  const width = track.clientWidth || 1;
  const count = track.querySelectorAll("img").length;
  if (!count) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(track.scrollLeft / width)));
}

function refreshGallery(track) {
  const gallery = track.closest(".gallery");
  const images = [...track.querySelectorAll("img")];
  const index = images.length ? slideIndex(track) : 0;
  const dots = gallery ? gallery.querySelector(".gallery-dots") : null;
  if (dots) {
    dots.innerHTML = images.length > 1
      ? images.map((_, dotIndex) => `<span class="dot${dotIndex === index ? " is-active" : ""}"></span>`).join("")
      : "";
  }
  if (gallery) {
    gallery.querySelectorAll(".gallery-nav").forEach((button) => {
      button.hidden = images.length < 2;
    });
  }
  const hint = gallery?.querySelector(".gallery-hint");
  if (hint) hint.hidden = images.length === 0;
  if (!images.length && gallery) {
    gallery.querySelectorAll(".gallery-nav, .gallery-dots, .gallery-hint").forEach((node) => node.remove());
    if (!gallery.querySelector(".fallback")) {
      const iconKind = gallery.closest("[data-icon]")?.dataset.icon || "dot";
      gallery.insertAdjacentHTML("beforeend", `<span class="fallback">${icon(iconKind, "rgba(255,255,255,0.72)")}</span>`);
    }
    track.remove();
    return;
  }
  const card = track.closest(".product-card");
  if (card) setCardLinks(card, images[index] ? (images[index].dataset.full || images[index].currentSrc || images[index].src) : "");
}

function bindGallery(track) {
  if (track.dataset.bound === "1") return;
  track.dataset.bound = "1";
  track.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.remove();
      refreshGallery(track);
    });
  });
  track.addEventListener("scroll", () => refreshGallery(track), { passive: true });
  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      track.scrollBy({
        left: (event.key === "ArrowRight" ? 1 : -1) * track.clientWidth,
        behavior: scrollBehavior(),
      });
    }
    if (event.key === "Enter") {
      event.preventDefault();
      openFromTrack(track);
    }
  });
  refreshGallery(track);
}

function bindHoverPreview(card) {
  if (!card || card.dataset.previewBound === "1") return;
  card.dataset.previewBound = "1";
  let timer = 0;
  const stop = () => {
    if (!timer) return;
    window.clearInterval(timer);
    timer = 0;
  };
  card.addEventListener("mouseenter", () => {
    stop();
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const track = card.querySelector("[data-gallery]");
    if (!track) return;
    const count = () => track.querySelectorAll("img").length;
    if (count() < 2) return;
    timer = window.setInterval(() => {
      const total = count();
      const width = track.clientWidth;
      if (total < 2 || !width) return;
      const next = (slideIndex(track) + 1) % total;
      track.scrollTo({ left: next * width, behavior: scrollBehavior() });
    }, 1500);
  });
  card.addEventListener("mouseleave", stop);
}

function hydrateGalleries(scope) {
  scope.querySelectorAll("[data-gallery]").forEach(bindGallery);
  scope.querySelectorAll(".product-card, .cat-card").forEach(bindHoverPreview);
  scope.querySelectorAll("img.cover").forEach((img) => {
    img.addEventListener("error", () => img.remove());
  });
}

function productCardHtml(product) {
  const availability = AVAILABILITY[product.availability] || AVAILABILITY.ask;
  const category = CATEGORIES.find((item) => item.slug === product.category);
  const iconKind = category ? category.icon : "dot";
  const tags = String(product.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean);
  const badgeTag = tags.includes("new") ? "New" : tags.includes("offer") ? "Offer" : tags.includes("seasonal") ? "Seasonal" : "";
  const images = productImageList(product);
  const photo = images[0] || "";
  const askHref = waLinkForProduct(product, photo);
  const reserveHref = waLinkForReserve(product, photo);
  return `
    <article class="product-card" data-product="${productRecord(product)}" data-product-id="${escapeHtml(product.id || "")}">
      <div class="product-media" data-icon="${escapeHtml(iconKind)}">
        ${badgeTag ? `<span class="product-tag">${escapeHtml(badgeTag)}</span>` : ""}
        <button type="button" class="share-btn" data-share aria-label="Share ${escapeHtml(product.name)}">${shareIcon(16)}</button>
        <div class="gallery">
          <span class="fallback">${icon(iconKind, "rgba(255,255,255,0.72)")}</span>
          ${galleryHtml(images, product.name)}
        </div>
      </div>
      <div class="product-body">
        <div class="product-details" role="button" tabindex="0" aria-label="View photos of ${escapeHtml(product.name)}">
          <p class="product-cat">${escapeHtml(categoryLabel(product.category))}</p>
          <h3>${escapeHtml(product.name)}</h3>
          <div class="product-meta">
            <span class="badge ${availability.className}">${escapeHtml(availability.label)}</span>
          </div>
          ${product.note ? `<p class="product-note">${escapeHtml(product.note)}</p>` : ""}
        </div>
        <div class="product-actions">
          <a class="btn btn-whatsapp btn-sm" data-intent="ask" target="_blank" rel="noopener" href="${escapeHtml(askHref)}">Ask on WhatsApp</a>
          <a class="btn btn-outline btn-sm" data-intent="reserve" target="_blank" rel="noopener" href="${escapeHtml(reserveHref)}">Reserve</a>
        </div>
      </div>
    </article>`;
}

function renderCategoryTiles(targetId) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.innerHTML = CATEGORIES.map((category) => {
    const images = categoryImageList(category);
    return `
      <a class="cat-card" href="category.html?cat=${encodeURIComponent(category.slug)}">
        <div class="cat-photo" data-icon="${escapeHtml(category.icon)}">
          <span class="fallback">${icon(category.icon, "rgba(255,255,255,0.72)")}</span>
          ${images[0] ? `<img class="cover" src="${escapeHtml(sizedImageUrl(images[0], 720))}" alt="" loading="lazy" decoding="async">` : ""}
        </div>
        <div class="cat-body">
          <h3>${escapeHtml(category.label)}</h3>
          <p>${escapeHtml(category.blurb)}</p>
          <span class="go">Browse</span>
        </div>
      </a>`;
  }).join("");
  hydrateGalleries(el);
}

function productHasTag(product, tag) {
  return String(product.tags || "").split(",").map((item) => item.trim()).includes(tag);
}

function matchesFeatured(product, { tag, category } = {}) {
  const byTag = tag ? productHasTag(product, tag) : false;
  const byCategory = category ? product.category === category : false;
  if (tag && category) return byTag || byCategory;
  if (tag) return byTag;
  if (category) return byCategory;
  return true;
}

async function renderFeatured(targetId, { tag, category, limit = 4 } = {}) {
  const el = document.getElementById(targetId);
  if (!el) return;
  const { items, status } = await loadCatalogue();
  if (status === "error") {
    el.innerHTML = statusCard("error");
    return;
  }
  const filtered = items.filter((product) => matchesFeatured(product, { tag, category }));
  const list = filtered.slice(0, limit);
  el.innerHTML = list.length ? list.map(productCardHtml).join("") : statusCard("empty");
  hydrateGalleries(el);
}

async function initCatalogueGrid({ gridId, filterBarId, searchId, resultCountId }) {
  const grid = document.getElementById(gridId);
  const bar = document.getElementById(filterBarId);
  const search = document.getElementById(searchId);
  const count = document.getElementById(resultCountId);
  const banner = document.getElementById("tagBanner");
  const { items, status } = await loadCatalogue();
  const params = new URLSearchParams(location.search);
  let activeCat = params.get("cat") || "all";
  const activeTag = params.get("tag") || "";
  if (search) search.value = params.get("q") || "";

  if (status === "error") {
    if (grid) grid.innerHTML = statusCard("error");
    if (count) count.textContent = "";
    if (search) search.disabled = true;
    return;
  }

  if (bar) {
    bar.innerHTML = [{ slug: "all", label: "All products" }, ...CATEGORIES].map((category) => (
      `<button type="button" class="chip" data-slug="${escapeHtml(category.slug)}" aria-pressed="${category.slug === activeCat ? "true" : "false"}">${escapeHtml(category.label)}</button>`
    )).join("");
    bar.addEventListener("click", (event) => {
      const button = event.target.closest(".chip");
      if (!button) return;
      activeCat = button.dataset.slug;
      [...bar.children].forEach((chip) => chip.setAttribute("aria-pressed", chip === button ? "true" : "false"));
      const url = new URL(location.href);
      url.searchParams.delete("fresh");
      if (activeCat === "all") url.searchParams.delete("cat");
      else url.searchParams.set("cat", activeCat);
      history.pushState({ cat: activeCat }, "", url);
      draw();
      if (typeof showCategoryCover === "function") showCategoryCover();
    });
  }

  window.addEventListener("popstate", () => {
    activeCat = new URLSearchParams(location.search).get("cat") || "all";
    if (bar) {
      [...bar.children].forEach((chip) => chip.setAttribute("aria-pressed", chip.dataset.slug === activeCat ? "true" : "false"));
    }
    draw();
    if (typeof showCategoryCover === "function") showCategoryCover();
  });

  if (search) search.addEventListener("input", draw);

  function syncBanner() {
    if (!banner) return;
    const titles = { new: "new arrivals", offer: "current offers", seasonal: "seasonal products" };
    banner.replaceChildren();
    if (!titles[activeTag]) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    const url = new URL("category.html", location.href);
    if (activeCat !== "all") url.searchParams.set("cat", activeCat);
    banner.append(document.createTextNode(`Showing ${titles[activeTag]}. `));
    const link = document.createElement("a");
    link.href = `${url.pathname.split("/").pop()}${url.search}`;
    link.textContent = "Show the full catalogue";
    banner.append(link);
  }

  function syncHeading() {
    const heading = document.getElementById("catHeading");
    const blurb = document.getElementById("catBlurb");
    const title = document.getElementById("pageTitle");
    const category = CATEGORIES.find((item) => item.slug === activeCat);
    const tagTitles = { new: "New arrivals", offer: "Current offers", seasonal: "Seasonal products" };
    if (category) {
      if (title) title.textContent = `${category.label} — Nayra Beauty`;
      if (heading) heading.textContent = category.label;
      if (blurb) blurb.textContent = `${category.blurb} Availability is a general label — message us on WhatsApp to confirm before a special trip.`;
      return;
    }
    if (tagTitles[activeTag]) {
      if (title) title.textContent = `${tagTitles[activeTag]} — Nayra Beauty`;
      if (heading) heading.textContent = tagTitles[activeTag];
      return;
    }
    if (title) title.textContent = "Catalogue — Nayra Beauty";
    if (heading) heading.textContent = "All products";
    if (blurb) blurb.textContent = "Every counter in the shop, in one catalogue. Availability is a general label, not an exact count — message us on WhatsApp to confirm before you make a special trip.";
  }

  function draw() {
    syncHeading();
    syncBanner();
    const query = (search?.value || "").toLowerCase().trim();
    const visible = items.filter((product) => {
      const matchesCat = activeCat === "all" || product.category === activeCat;
      const haystack = [product.name, product.note, product.tags, categoryLabel(product.category)].join(" ").toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesTag = !activeTag || matchesFeatured(product, {
        tag: activeTag,
        category: activeTag === "seasonal" ? "seasonal" : "",
      });
      return matchesCat && matchesQuery && matchesTag;
    });
    grid.innerHTML = visible.length ? visible.map(productCardHtml).join("") : statusCard("empty");
    hydrateGalleries(grid);
    if (count) count.textContent = `${visible.length} item${visible.length === 1 ? "" : "s"}`;
    const focusId = new URLSearchParams(location.search).get("id");
    if (focusId) {
      const card = [...grid.querySelectorAll("[data-product-id]")].find((el) => el.dataset.productId === focusId);
      if (card) {
        card.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
        card.classList.add("is-shared-focus");
        const track = card.querySelector("[data-gallery]");
        if (track) window.setTimeout(() => openFromTrack(track), 280);
      }
    }
  }

  draw();
}

/* ---------------------------------------------------------------
   Photo dialog
   --------------------------------------------------------------- */
let lightboxState = { images: [], index: 0, product: null };

function ensureLightbox() {
  let dialog = document.getElementById("lightbox");
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "lightbox";
  dialog.className = "lightbox";
  dialog.innerHTML = `
    <div class="lightbox-stage">
      <button type="button" class="lightbox-close" aria-label="Close">×</button>
      <button type="button" class="lightbox-nav is-prev" aria-label="Previous photo">${chevron("prev")}</button>
      <img id="lightboxImg" alt="">
      <button type="button" class="lightbox-nav is-next" aria-label="Next photo">${chevron("next")}</button>
    </div>
    <div class="lightbox-footer">
      <div class="lightbox-heading">
        <h3 id="lightboxTitle"></h3>
        <span class="badge" id="lightboxBadge"></span>
      </div>
      <p class="lightbox-note" id="lightboxNote" hidden></p>
      <p class="lightbox-hint" id="lightboxHint"></p>
      <div class="lightbox-dots" id="lightboxDots" aria-hidden="true"></div>
      <div class="lightbox-actions">
        <a class="btn btn-whatsapp btn-sm" id="lightboxWa" target="_blank" rel="noopener">Ask on WhatsApp</a>
        <a class="btn btn-outline btn-sm" id="lightboxReserve" target="_blank" rel="noopener">Reserve</a>
        <button type="button" class="share-btn share-btn-light" id="lightboxShare" aria-label="Share this product">${shareIcon(18)}</button>
      </div>
    </div>`;
  document.body.appendChild(dialog);
  dialog.querySelector(".lightbox-close").addEventListener("click", () => dialog.close());
  dialog.querySelector("#lightboxShare").addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const photo = lightboxState.images[lightboxState.index] || "";
    const image = document.getElementById("lightboxImg");
    shareProduct(lightboxState.product, photo, event.currentTarget, image);
  });
  dialog.addEventListener("click", (event) => {
    if (event.target.closest(".lightbox-stage, .lightbox-footer")) return;
    dialog.close();
  });
  dialog.querySelector(".is-prev").addEventListener("click", () => lightboxShow(lightboxState.index - 1));
  dialog.querySelector(".is-next").addEventListener("click", () => lightboxShow(lightboxState.index + 1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") lightboxShow(lightboxState.index - 1);
    if (event.key === "ArrowRight") lightboxShow(lightboxState.index + 1);
  });
  dialog.addEventListener("close", () => { dialog.querySelector("#lightboxImg").removeAttribute("src"); });
  let touchX = null;
  dialog.addEventListener("touchstart", (event) => { touchX = event.touches[0].clientX; }, { passive: true });
  dialog.addEventListener("touchend", (event) => {
    if (touchX === null) return;
    const delta = event.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) > 40) lightboxShow(lightboxState.index + (delta < 0 ? 1 : -1));
    touchX = null;
  });
  return dialog;
}

function openLightbox(product, images, startIndex) {
  if (!product || !images.length) return;
  const dialog = ensureLightbox();
  lightboxState = { images, index: startIndex || 0, product };
  document.getElementById("lightboxTitle").textContent = product.name;
  const note = document.getElementById("lightboxNote");
  note.textContent = product.note || "";
  note.hidden = !product.note;
  const availability = AVAILABILITY[product.availability] || AVAILABILITY.ask;
  const badge = document.getElementById("lightboxBadge");
  badge.textContent = availability.label;
  badge.className = `badge ${availability.className}`;
  lightboxShow(lightboxState.index);
  if (!dialog.open) dialog.showModal();
}

function lightboxShow(index) {
  const state = lightboxState;
  if (!state.images.length) return;
  state.index = ((index % state.images.length) + state.images.length) % state.images.length;
  const src = state.images[state.index];
  const image = document.getElementById("lightboxImg");
  image.src = src;
  image.alt = `${state.product.name}, photo ${state.index + 1} of ${state.images.length}`;
  document.getElementById("lightboxHint").textContent = state.images.length > 1
    ? `Photo ${state.index + 1} of ${state.images.length}`
    : "This is the photo that will be sent with your message.";
  document.getElementById("lightboxDots").innerHTML = state.images.length > 1
    ? state.images.map((_, dotIndex) => `<span class="dot${dotIndex === state.index ? " is-active" : ""}"></span>`).join("")
    : "";
  document.querySelectorAll("#lightbox .lightbox-nav").forEach((button) => {
    button.hidden = state.images.length < 2;
  });
  document.getElementById("lightboxWa").href = waLinkForProduct(state.product, src);
  document.getElementById("lightboxReserve").href = waLinkForReserve(state.product, src);
}

function openFromTrack(track) {
  const product = readProduct(track);
  const images = [...track.querySelectorAll("img")].map((img) => img.dataset.full || img.currentSrc || img.src);
  if (!product || !images.length) return;
  openLightbox(product, images, slideIndex(track));
}

document.addEventListener("click", (event) => {
  const shareBtn = event.target.closest("[data-share]");
  if (shareBtn) {
    event.preventDefault();
    event.stopPropagation();
    const card = shareBtn.closest(".product-card");
    const product = readProduct(shareBtn);
    const track = card?.querySelector("[data-gallery]");
    const images = track ? [...track.querySelectorAll("img")] : [];
    const current = track && images.length ? images[slideIndex(track)] || images[0] : images[0];
    const photo = current ? (current.dataset.full || current.currentSrc || current.src) : "";
    shareProduct(product, photo, shareBtn, current);
    return;
  }
  const waBtn = event.target.closest('[data-intent="ask"], [data-intent="reserve"], #lightboxWa, #lightboxReserve');
  if (waBtn) {
    event.preventDefault();
    event.stopPropagation();
    const intent = waBtn.id === "lightboxReserve" || waBtn.dataset.intent === "reserve" ? "reserve" : "ask";
    let product = null;
    let photo = "";
    let imgEl = null;
    if (waBtn.closest("#lightbox")) {
      product = lightboxState.product;
      photo = lightboxState.images[lightboxState.index] || "";
      imgEl = document.getElementById("lightboxImg");
    } else {
      const card = waBtn.closest(".product-card");
      product = readProduct(waBtn);
      const track = card?.querySelector("[data-gallery]");
      const images = track ? [...track.querySelectorAll("img")] : [];
      imgEl = track && images.length ? images[slideIndex(track)] || images[0] : images[0];
      photo = imgEl ? (imgEl.dataset.full || imgEl.currentSrc || imgEl.src) : "";
    }
    if (!product) {
      window.open(waBtn.href, "_blank", "noopener");
      return;
    }
    sendProductToWhatsApp(product, photo, imgEl, intent, waBtn.href);
    return;
  }
  const nav = event.target.closest(".gallery-nav");
  if (nav) {
    event.preventDefault();
    event.stopPropagation();
    const track = nav.closest(".gallery")?.querySelector("[data-gallery]");
    if (!track) return;
    const direction = nav.classList.contains("is-next") ? 1 : -1;
    track.scrollBy({ left: direction * track.clientWidth, behavior: scrollBehavior() });
    return;
  }
  const opener = event.target.closest(".product-details");
  if (opener) {
    const fromDetails = opener.closest(".product-card")?.querySelector("[data-gallery]");
    if (fromDetails) openFromTrack(fromDetails);
    return;
  }
  const track = event.target.closest("[data-gallery]");
  if (!track) return;
  openFromTrack(track);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const opener = event.target.closest(".product-details");
  if (!opener || event.target !== opener) return;
  event.preventDefault();
  const track = opener.closest(".product-card")?.querySelector("[data-gallery]");
  if (track) openFromTrack(track);
});
