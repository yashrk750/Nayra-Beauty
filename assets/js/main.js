/* ============================================================
   NAYRA BEAUTY — shared header, footer, and page setup
   ============================================================ */

const NAV_ITEMS = [
  { href: "index.html", label: "Home", key: "home", icon: "home" },
  { href: "category.html", label: "Categories", key: "categories", icon: "shop" },
  { href: "location.html", label: "Visit Us", key: "location", icon: "visit" },
  { href: "contact.html", label: "Contact", key: "contact", icon: "contact" },
];

function brandMark(size = 36) {
  return `<span class="brand-mark" style="width:${size}px;height:${size}px"><img src="assets/img/logo.jpg" alt=""><span class="brand-fallback" aria-hidden="true">N</span></span>`;
}

function bindBrandImages(root) {
  root.querySelectorAll(".brand-mark img").forEach((img) => {
    img.addEventListener("error", () => img.remove());
  });
}

function searchIcon(size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="2"/><path d="M16 16.5 20.5 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
}

function callIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.5 21 3 13.5 3 4c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1L6.6 10.8Z" fill="currentColor"/></svg>`;
}

function waIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.06-1.33A10 10 0 1 0 12 2Z" fill="currentColor" opacity=".18"/><path d="M17 14.3c-.3-.15-1.8-.9-2.1-1-.28-.1-.48-.15-.68.15-.2.3-.78 1-.96 1.2-.17.2-.35.22-.65.07-.3-.15-1.24-.46-2.36-1.47-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.68-1.64-.94-2.25-.25-.6-.5-.5-.68-.51h-.58c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.62.71.23 1.36.2 1.87.12.57-.09 1.8-.73 2.05-1.44.25-.71.25-1.31.17-1.44-.07-.13-.27-.2-.57-.35Z" fill="currentColor"/></svg>`;
}

function igIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.15" fill="currentColor"/></svg>`;
}

function renderHours(targetId, modifier) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.className = modifier ? `hours-list ${modifier}` : "hours-list";
  el.innerHTML = STORE.hours.map((slot) => (
    `<li><span class="day">${escapeHtml(slot.day)}</span><span class="time">${escapeHtml(slot.time)}</span></li>`
  )).join("");
}

function renderHeader(activeKey) {
  const el = document.getElementById("site-header");
  if (!el) return;
  el.innerHTML = `
    <div class="nav">
      <a href="index.html" class="brand">
        ${brandMark(36)}
        <span class="brand-name">Nayra <em>Beauty</em></span>
      </a>
      <a class="nav-cta nav-call-mobile" href="tel:${STORE.callNumber}">${callIcon(16)} <span>Call</span></a>
      <button class="nav-toggle" id="navToggle" aria-label="Open menu" aria-expanded="false" aria-controls="navLinks">
        <span></span><span></span><span></span>
      </button>
      <ul class="nav-links" id="navLinks">
        ${NAV_ITEMS.map((item) => `<li><a href="${item.href}" ${item.key === activeKey ? 'class="active" aria-current="page"' : ""}>${tabIcon(item.icon, 16)}<span>${item.label}</span></a></li>`).join("")}
        <li class="nav-search">
          <form class="nav-search-form" role="search" action="category.html" method="get">
            <label class="visually-hidden" for="navSearch">Search products</label>
            <input id="navSearch" type="search" name="q" placeholder="Search products" enterkeyhint="search" autocomplete="off">
            <button type="submit" aria-label="Search products">${searchIcon(16)}</button>
          </form>
        </li>
        <li><a class="nav-cta" href="tel:${STORE.callNumber}">${callIcon(16)} <span>Call the shop</span></a></li>
      </ul>
    </div>`;
  bindBrandImages(el);
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  const setOpen = (open) => {
    links.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  const navSearch = document.getElementById("navSearch");
  const currentQuery = new URLSearchParams(location.search).get("q") || "";
  if (navSearch && currentQuery) navSearch.value = currentQuery;
  toggle.addEventListener("click", () => setOpen(!links.classList.contains("open")));
  links.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  const email = STORE.email
    ? `<li><a href="mailto:${escapeHtml(STORE.email)}">${escapeHtml(STORE.email)}</a></li>`
    : "";
  el.innerHTML = `
    <div class="container footer-grid">
      <div>
        <div class="brand">
          ${brandMark(32)}
          <span class="brand-name">Nayra <em>Beauty</em></span>
        </div>
        <p>${escapeHtml(STORE.replyLine)}</p>
      </div>
      <div>
        <h2>Shop</h2>
        <ul class="footer-links">
          ${visibleShopCategories(lastCatalogueItems).map((category) => `<li><a href="category.html?cat=${encodeURIComponent(category.slug)}">${escapeHtml(category.label)}</a></li>`).join("")}
        </ul>
      </div>
      <div>
        <h2>Store</h2>
        <ul class="footer-links">
          <li><a href="about.html">About the store</a></li>
          <li><a href="location.html">Location and hours</a></li>
          <li><a href="delivery-returns.html">Delivery and returns</a></li>
          <li><a href="contact.html">Contact</a></li>
        </ul>
      </div>
      <div>
        <h2>Reach us</h2>
        <ul class="footer-links">
          <li><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp: ${escapeHtml(STORE.phoneDisplay)}</a></li>
          <li><a href="tel:${STORE.callNumber}">Call: ${escapeHtml(STORE.phoneDisplay)}</a></li>
          <li><a href="${escapeHtml(STORE.mapsUrl)}" target="_blank" rel="noopener">Get directions</a></li>
          <li><a href="${escapeHtml(STORE.instagram)}" target="_blank" rel="noopener">Instagram</a></li>
          ${email}
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© <span id="year"></span> ${escapeHtml(STORE.name)}. All products subject to availability in store.</span>
      <span>${escapeHtml(STORE.address)}</span>
    </div>`;
  bindBrandImages(el);
  document.getElementById("year").textContent = new Date().getFullYear();
}

function focusCatalogueSearch() {
  if (location.hash !== "#searchInput") return;
  const search = document.getElementById("searchInput");
  if (!search) return;
  search.focus({ preventScroll: true });
  search.closest(".catalogue-bar")?.scrollIntoView({ block: "center" });
}

function tabIcon(name, size = 22) {
  const paths = {
    home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" fill="currentColor"/>',
    shop: '<path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="6.25" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16.5 20.5 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    visit: '<path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="11" r="2.1" fill="currentColor"/>',
    contact: '<path d="M5 6.5h14v11H5v-11Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="m5 7 7 6 7-6" fill="none" stroke="currentColor" stroke-width="2"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
}

function renderAppBar(activeKey) {
  document.querySelector(".app-tabbar")?.remove();
  const current = location.hash === "#searchInput" ? "search" : (activeKey === "categories" ? "shop" : activeKey);
  const tabs = [
    { key: "home", href: "index.html", label: "Home", icon: "home" },
    { key: "shop", href: "category.html", label: "Shop", icon: "shop" },
    { key: "search", href: "category.html#searchInput", label: "Search", icon: "search" },
    { key: "location", href: "location.html", label: "Visit", icon: "visit" },
    { key: "contact", href: "contact.html", label: "Contact", icon: "contact" },
  ];
  const bar = document.createElement("nav");
  bar.className = "app-tabbar";
  bar.setAttribute("aria-label", "Shop");
  bar.innerHTML = tabs.map((tab) => (
    `<a href="${tab.href}" class="${tab.key === current ? "active" : ""}" ${tab.key === current ? 'aria-current="page"' : ""}>${tabIcon(tab.icon)}<span>${tab.label}</span></a>`
  )).join("");
  document.body.appendChild(bar);
}

function renderWaFloat() {
  const el = document.getElementById("wa-float");
  if (!el) return;
  const ig = STORE.instagram
    ? `<a class="ig-float" href="${escapeHtml(STORE.instagram)}" target="_blank" rel="noopener">${igIcon(20)} <span>Instagram</span></a>`
    : "";
  el.classList.add("float-actions");
  el.innerHTML = `${ig}<a class="wa-float" href="${waLink("Hi Nayra Beauty! I have a question.")}" target="_blank" rel="noopener">${waIcon(20)} <span>Chat on WhatsApp</span></a>`;
}

function fullAddress() {
  const extras = STORE.city.split(",").map((part) => part.trim()).filter((part) => part && !STORE.address.toLowerCase().includes(part.toLowerCase()));
  return extras.length ? `${STORE.address}, ${extras.join(", ")}` : STORE.address;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function setHref(id, value) {
  const el = document.getElementById(id);
  if (el) el.href = value;
}

function startHeroMotion(frame) {
  if (!frame || frame.dataset.motion === "1") return;
  frame.dataset.motion = "1";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  window.setInterval(() => {
    frame.querySelectorAll("[data-hero-track]").forEach((track) => {
      const images = track.querySelectorAll("img");
      const width = track.clientWidth;
      if (images.length < 2 || !width) return;
      const index = Math.round(track.scrollLeft / width);
      const next = (index + 1) % images.length;
      track.scrollTo({ left: next * width, behavior: "smooth" });
    });
  }, 1500);
}

function renderHeroPhotos(items) {
  const el = document.getElementById("heroPhotos");
  if (!el || typeof CATEGORIES === "undefined") return;
  const shopItems = shopProducts(items || lastCatalogueItems);
  const picks = visibleShopCategories(shopItems).slice(0, 3);
  if (!picks.length) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = picks.map((category) => {
    const fromProducts = shopItems
      .filter((product) => product.category === category.slug)
      .flatMap((product) => productImageList(product));
    const images = [...new Set([...(categoryImageList(category) || []), ...fromProducts])].filter(Boolean).slice(0, 6);
    if (!images.length) return `<span class="hero-fallback">${escapeHtml(category.label)}</span>`;
    const slides = images.map((src, index) => (
      `<img src="${escapeHtml(sizedImageUrl(src, 800))}" alt="${escapeHtml(category.label)}" ${index === 0 ? "loading=\"eager\" fetchpriority=\"high\"" : "loading=\"lazy\""} decoding="async">`
    )).join("");
    return `<div class="hero-slide"><div class="hero-track" data-hero-track>${slides}</div></div>`;
  }).join("");
  startHeroMotion(el);
}

function initHome() {
  setText("heroHeading", STORE.tagline);
  setHref("heroWa", waLink("Hi Nayra Beauty! I'd love to know what's new in store."));
  setHref("heroDir", STORE.mapsUrl);
  setText("heroAddress", fullAddress());
  renderHours("heroHours");
  setText("stripAddress", fullAddress());
  setHref("dirLink", STORE.mapsUrl);
  setHref("bandWa", waLink("Hi Nayra Beauty! I'd love to know what's new in store."));
  renderCategoryTiles("catTiles");
  renderHeroPhotos();
  loadCatalogue().then((result) => {
    renderCategoryTiles("catTiles");
    renderHeroPhotos(result && result.items);
  });
  renderFeatured("seasonal", { tag: "seasonal", category: "seasonal", limit: 4 });
  renderFeatured("newArrivals", { tag: "new", limit: 4 });
  renderFeatured("offers", { tag: "offer", limit: 4 });
}

function initAbout() {
  setHref("aboutWa", waLink("Hi Nayra Beauty! I'd love to know more about the shop."));
}

function initContact() {
  setHref("askWa", waLink("Hi Nayra Beauty! I have a question."));
  setHref("callBtn", `tel:${STORE.callNumber}`);
  setHref("dirBtn", STORE.mapsUrl);
  const list = document.getElementById("contactFacts");
  if (!list) return;
  const rows = [
    ["WhatsApp", STORE.phoneDisplay],
    ["Phone", STORE.phoneDisplay],
  ];
  if (STORE.email) rows.push(["Email", STORE.email]);
  rows.push(["Address", STORE.address]);
  const handle = String(STORE.instagram || "").replace(/\/+$/, "").split("/").pop();
  const instaLabel = handle ? `@${handle}` : "Instagram";
  list.innerHTML = rows.map(([label, value]) => (
    `<li><span class="k">${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></li>`
  )).join("") + `<li><span class="k">Instagram</span><span><a id="cInsta" target="_blank" rel="noopener">${escapeHtml(instaLabel)}</a></span></li>`;
  setHref("cInsta", STORE.instagram);
}

function initLocation() {
  setText("locAddress", STORE.address);
  setText("locCity", STORE.city);
  setHref("dirBtn", STORE.mapsUrl);
  setHref("callBtn", `tel:${STORE.callNumber}`);
  const map = document.getElementById("mapFrame");
  if (map) map.src = mapsEmbedSrc();
  renderHours("hoursList", "on-light");
  setHref("reserveWa", waLink("Hi Nayra Beauty! I'd like to reserve an item — could you hold it for me?"));
}

function initDelivery() {
  setText("exchangeDays", String(STORE.exchangeDays));
  setText(
    "exchangeCopy",
    `Unworn items with the tag intact can usually be exchanged within ${STORE.exchangeDays} days of purchase, at the counter. Bring the item and your receipt.`
  );
  const list = document.getElementById("policyList");
  if (list) {
    const policies = [...STORE.policies, { label: "Payments", text: STORE.payments }];
    list.innerHTML = policies.map((policy) => (
      `<li><span class="k">${escapeHtml(policy.label)}</span><span>${escapeHtml(policy.text)}</span></li>`
    )).join("");
  }
  setHref("drWa", waLink("Hi Nayra Beauty! I have a question about delivery or an exchange."));
}

function applyCategoryHeading() {
  const params = new URLSearchParams(location.search);
  const slug = params.get("cat");
  const tag = params.get("tag");
  const category = CATEGORIES.find((item) => item.slug === slug);
  const heading = document.getElementById("catHeading");
  const blurb = document.getElementById("catBlurb");
  const title = document.getElementById("pageTitle");
  if (category) {
    if (title) title.textContent = `${category.label} — Nayra Beauty`;
    if (heading) heading.textContent = category.label;
    if (blurb) blurb.textContent = `${category.blurb} Availability is a general label — message us on WhatsApp to confirm before a special trip.`;
  } else if (tag) {
    const titles = { new: "New arrivals", offer: "Current offers", seasonal: "Seasonal products" };
    const label = titles[tag] || "Products";
    if (title) title.textContent = `${label} — Nayra Beauty`;
    if (heading) heading.textContent = label;
  }
}

function showCategoryCover() {
  const img = document.getElementById("catCover");
  if (!img) return;
  const slug = new URLSearchParams(location.search).get("cat");
  const category = visibleShopCategories(lastCatalogueItems).find((item) => item.slug === slug) || CATEGORIES.find((item) => item.slug === slug);
  const src = category && shopProducts(lastCatalogueItems).some((product) => product.category === slug)
    ? categoryImageList(category)[0]
    : "";
  if (!src) {
    img.hidden = true;
    return;
  }
  img.hidden = false;
  img.src = sizedImageUrl(src, 900);
  img.alt = category.label;
  img.loading = "eager";
  img.decoding = "async";
}

function initCategory() {
  setHref("noteWa", waLink("Hi Nayra Beauty! I'm looking for something that might not be on the site — can you check for me?"));
  applyCategoryHeading();
  loadCatalogue().then(() => {
    applyCategoryHeading();
    showCategoryCover();
  });
  initCatalogueGrid({
    gridId: "productGrid",
    filterBarId: "filterBar",
    searchId: "searchInput",
    resultCountId: "resultCount",
  });
  focusCatalogueSearch();
}

function shopVisitorId() {
  const key = "nayra_visitor";
  const fresh = () => (Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/gi, "").slice(0, 24);
  try {
    let id = localStorage.getItem(key) || "";
    if (!/^[a-z0-9]{8,40}$/i.test(id)) {
      id = fresh();
      localStorage.setItem(key, id);
    }
    return id;
  } catch (e) {
    return fresh();
  }
}

function isShopAdminBrowsing() {
  try {
    if (sessionStorage.getItem("nayra_admin")) return true;
    if (localStorage.getItem("nayra_admin_mode") === "1") return true;
  } catch (e) { /* ignore */ }
  return false;
}

function setShopAdminBrowsing(on) {
  try {
    if (on) localStorage.setItem("nayra_admin_mode", "1");
    else localStorage.removeItem("nayra_admin_mode");
  } catch (e) { /* ignore */ }
}

function trackShopEvent(eventName) {
  const page = document.body.dataset.page || "";
  if (page === "admin" || page === "photos" || !STORE.catalogueJsonUrl) return;
  if (isShopAdminBrowsing()) return;
  try { if (sessionStorage.getItem("nayra_track_off")) return; } catch (e) { /* keep trying */ }
  const join = STORE.catalogueJsonUrl.includes("?") ? "&" : "?";
  const url = `${STORE.catalogueJsonUrl}${join}page=track&event=${encodeURIComponent(eventName)}&vid=${encodeURIComponent(shopVisitorId())}&p=${encodeURIComponent(page)}&t=${Date.now()}`;
  fetch(url, { cache: "no-store" })
    .then((res) => res.json())
    .then((data) => {
      if (!data || data.ok !== true) {
        try { sessionStorage.setItem("nayra_track_off", "1"); } catch (e) { /* ignore */ }
      }
    })
    .catch(() => { /* the shop still works when the count cannot be saved */ });
}

function trackShopVisit() {
  const page = document.body.dataset.page || "";
  if (page === "admin" || page === "photos" || isShopAdminBrowsing()) return;
  trackShopEvent("view");
  try {
    if (sessionStorage.getItem("nayra_checked")) return;
    sessionStorage.setItem("nayra_checked", "1");
  } catch (e) { /* count this open even when storage is blocked */ }
  trackShopEvent("check");
}

function trackShopClick(event) {
  const page = document.body.dataset.page || "";
  if (page === "admin" || page === "photos" || isShopAdminBrowsing()) return;
  const link = event.target.closest("a[href]");
  if (!link) return;
  const href = link.href || "";
  if (link.dataset.intent === "ask") trackShopEvent("ask");
  else if (link.dataset.intent === "reserve") trackShopEvent("reserve");
  else if (href.includes("wa.me") || href.includes("api.whatsapp.com")) trackShopEvent("whatsapp");
  else if (href.startsWith("tel:")) trackShopEvent("call");
  else if (href.includes("instagram.com")) trackShopEvent("instagram");
  else if (link.id === "heroDir" || link.id === "dirLink" || link.id === "dirBtn" || href.includes("google.com/maps") || href.includes("maps.app.goo.gl") || (STORE.mapsUrl && href.startsWith(STORE.mapsUrl))) trackShopEvent("directions");
}

function sheetEditUrl() {
  const match = String(STORE.catalogueSheetCsvUrl || "").match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? `https://docs.google.com/spreadsheets/d/${match[1]}/edit` : "";
}

function uploadPageUrl() {
  try { return new URL("photos.html", location.href).href; } catch (e) { return "photos.html"; }
}

function formatCount(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function statCard(label, value, detail) {
  return `<article class="stat-card"><p class="label">${escapeHtml(label)}</p><p class="num">${escapeHtml(formatCount(value))}</p><p>${escapeHtml(detail)}</p></article>`;
}

function renderAdminStats(data, rangeKey) {
  const root = document.getElementById("adminStats");
  if (!root) return;
  const sheet = sheetEditUrl();
  const upload = uploadPageUrl();
  const actions = `
    <div class="admin-actions">
      ${sheet ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(sheet)}" target="_blank" rel="noopener">Open the sheet</a>` : ""}
      ${upload ? `<a class="btn btn-outline btn-sm" href="${escapeHtml(upload)}" target="_blank" rel="noopener">Phone photo page</a>` : ""}
      <a class="btn btn-outline btn-sm" href="category.html?fresh=1">Open the live catalogue</a>
    </div>`;
  if (!data || data.stats !== true) {
    root.innerHTML = `
      <div class="stat-panel">
        <p class="label">Counts</p>
        <h2>Deploy the updated script to start the counts</h2>
        <p>The admin page is ready. Paste <code>apps-script/Code.gs</code> into the sheet's Apps Script project, save it, and deploy a new web app version. After that, visits and contact taps from the shop are saved here. This page stays off the shop menu.</p>
        ${actions}
      </div>`;
    return;
  }
  const range = (data.ranges && data.ranges[rangeKey]) || {};
  const ranges = [
    ["today", "Today"],
    ["week", "7 days"],
    ["month", "30 days"],
    ["all", "All time"],
  ];
  const days = Array.isArray(data.days) ? data.days : [];
  const maxViews = Math.max(1, ...days.map((day) => Number(day.views) || 0));
  const bars = days.map((day) => {
    const height = Math.max(4, Math.round(((Number(day.views) || 0) / maxViews) * 100));
    const label = String(day.date || "").slice(5);
    return `<div><b style="height:${height}px" title="${escapeHtml(day.date || "")}"></b><small>${escapeHtml(label)}</small></div>`;
  }).join("");
  const pages = (data.pages || []).filter((page) => Number(page.count) > 0);
  const pageRows = pages.length
    ? pages.map((page) => `<tr><td>${escapeHtml(page.label || page.page)}</td><td>${escapeHtml(formatCount(page.count))}</td></tr>`).join("")
    : `<tr><td colspan="2">No page counts in the last 30 days yet.</td></tr>`;
  root.innerHTML = `
    <div class="stat-switch" role="group" aria-label="Time range">
      ${ranges.map(([key, label]) => `<button type="button" class="chip" data-range="${key}" aria-pressed="${key === rangeKey ? "true" : "false"}">${label}</button>`).join("")}
    </div>
    <div class="stat-grid">
      ${statCard("People who visited", range.visitors, "Different people who opened the shop.")}
      ${statCard("Times the shop was checked", range.checks, "Includes someone coming back later.")}
      ${statCard("People who contacted", range.contacted, "WhatsApp, a call, a product question, or reserve.")}
      ${statCard("Pages opened", range.views, "Each page they looked at.")}
      ${statCard("WhatsApp taps", range.whatsapp, "General WhatsApp buttons.")}
      ${statCard("Product questions", range.asks, "Ask on a product.")}
      ${statCard("Reserve taps", range.reserves, "Asked to hold an item.")}
      ${statCard("Calls", range.calls, "Tapped the phone number.")}
      ${statCard("Direction taps", range.directions, "Opened the map.")}
      ${statCard("Instagram taps", range.instagram, "Opened the shop Instagram.")}
    </div>
    <div class="stat-panel">
      <p class="label">Last 14 days</p>
      <h2>Pages opened</h2>
      <div class="day-bars">${bars}</div>
    </div>
    <div class="stat-panel">
      <p class="label">Last 30 days</p>
      <h2>Where they looked</h2>
      <table class="stat-table"><thead><tr><th>Page</th><th>Opens</th></tr></thead><tbody>${pageRows}</tbody></table>
    </div>
    <p class="stat-note">These are counts only. Names, phone numbers, and messages are not stored. Save this page — it is not in the shop menu.</p>
    ${actions}
    ${data.error ? `<p class="stat-note">${escapeHtml(data.error)}</p>` : ""}`;
}

function sha256Text(input) {
  const k = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const bytes = Array.from(new TextEncoder().encode(input));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  for (let i = 3; i >= 0; i -= 1) bytes.push((hi >>> (i * 8)) & 0xff);
  for (let i = 3; i >= 0; i -= 1) bytes.push((lo >>> (i * 8)) & 0xff);
  let h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rotr = (n, x) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < bytes.length; i += 64) {
    const w = new Array(64);
    for (let t = 0; t < 16; t += 1) {
      w[t] = ((bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t += 1) {
      const s0 = (rotr(7, w[t - 15]) ^ rotr(18, w[t - 15]) ^ (w[t - 15] >>> 3)) >>> 0;
      const s1 = (rotr(17, w[t - 2]) ^ rotr(19, w[t - 2]) ^ (w[t - 2] >>> 10)) >>> 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t += 1) {
      const s1 = (rotr(6, e) ^ rotr(11, e) ^ rotr(25, e)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (hh + s1 + ch + k[t] + w[t]) >>> 0;
      const s0 = (rotr(2, a) ^ rotr(13, a) ^ rotr(22, a)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (s0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h = [h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e, h[5] + f, h[6] + g, h[7] + hh].map((x) => x >>> 0);
  }
  return h.map((x) => x.toString(16).padStart(8, "0")).join("");
}

function adminSessionKey() {
  try { return sessionStorage.getItem("nayra_admin") || ""; } catch (e) { return ""; }
}

function startAdminStats() {
  const root = document.getElementById("adminStats");
  const key = adminSessionKey();
  if (!root || !STORE.catalogueJsonUrl || !key) {
    renderAdminStats(null, "today");
    return;
  }
  const join = STORE.catalogueJsonUrl.includes("?") ? "&" : "?";
  let report = null;
  let rangeKey = "today";
  const draw = () => renderAdminStats(report, rangeKey);
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-range]");
    if (!button) return;
    rangeKey = button.dataset.range;
    draw();
  });
  fetch(`${STORE.catalogueJsonUrl}${join}page=stats&key=${encodeURIComponent(key)}&t=${Date.now()}`, { cache: "no-store" })
    .then((res) => res.json())
    .then((data) => {
      if (!data || data.stats === false) {
        try { sessionStorage.removeItem("nayra_admin"); } catch (e) { /* ask again */ }
        location.reload();
        return;
      }
      report = data;
      draw();
    })
    .catch(() => { report = null; draw(); });
}

function initAdmin() {
  const form = document.getElementById("adminLoginForm");
  const login = document.getElementById("adminLogin");
  const privateBlock = document.getElementById("adminPrivate");
  const error = document.getElementById("adminError");
  const unlock = () => {
    if (login) login.hidden = true;
    if (privateBlock) privateBlock.hidden = false;
    startAdminStats();
  };
  document.getElementById("adminLogout")?.addEventListener("click", () => {
    try { sessionStorage.removeItem("nayra_admin"); } catch (e) { /* ignore */ }
    setShopAdminBrowsing(false);
    location.reload();
  });
  if (adminSessionKey()) {
    setShopAdminBrowsing(true);
    unlock();
    return;
  }
  if (!form || !STORE.catalogueJsonUrl) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = String(new FormData(form).get("id") || "").trim();
    const password = String(new FormData(form).get("password") || "");
    const key = sha256Text(`${id}\n${password}`);
    const join = STORE.catalogueJsonUrl.includes("?") ? "&" : "?";
    if (error) error.textContent = "";
    fetch(`${STORE.catalogueJsonUrl}${join}page=stats&key=${encodeURIComponent(key)}&t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data || data.stats === false) {
          if (error) error.textContent = "That id or password is not right.";
          return;
        }
        try { sessionStorage.setItem("nayra_admin", key); } catch (e) { /* this tab still opens */ }
        setShopAdminBrowsing(true);
        form.reset();
        unlock();
      })
      .catch(() => {
        if (error) error.textContent = "The shop could not check that sign-in.";
      });
  });
}

const PAGE_INIT = {
  home: initHome,
  about: initAbout,
  categories: initCategory,
  location: initLocation,
  delivery: initDelivery,
  contact: initContact,
  admin: initAdmin,
};

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ensureBootScreen() {
  let screen = document.getElementById("bootScreen");
  if (screen) return screen;
  screen = document.createElement("div");
  screen.id = "bootScreen";
  screen.className = "boot-screen";
  screen.setAttribute("role", "status");
  screen.setAttribute("aria-live", "polite");
  screen.setAttribute("aria-busy", "true");
  screen.innerHTML = `
    <div class="boot-inner">
      <div class="boot-mark" aria-hidden="true">N</div>
      <p class="boot-brand">Nayra <em>Beauty</em></p>
      <p class="boot-note">Opening the shop…</p>
      <div class="boot-bar" aria-hidden="true"><span></span></div>
    </div>`;
  document.body.prepend(screen);
  return screen;
}

function photoTargets() {
  const limit = window.innerHeight + 240;
  return [...document.querySelectorAll(
    ".hero-photos img, .cat-grid img, #catCover:not([hidden]), .product-card .gallery-track img:first-child"
  )].filter((img) => {
    if (!img.getAttribute("src")) return false;
    const top = img.getBoundingClientRect().top;
    return top < limit;
  });
}

function waitForImage(img) {
  if (img.complete) return Promise.resolve();
  img.loading = "eager";
  return Promise.race([
    new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
    }),
    new Promise((resolve) => window.setTimeout(resolve, 2500)),
  ]);
}

function waitForPhotos({ timeoutMs = 9000 } = {}) {
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      const images = photoTargets();
      images.forEach((img) => { if (!img.complete) img.loading = "eager"; });
      const pending = images.filter((img) => !img.complete);
      const elapsed = Date.now() - started;
      if ((!pending.length && images.length) || (!images.length && elapsed > 2200) || elapsed >= timeoutMs) {
        Promise.all(images.map(waitForImage)).then(() => resolve()).catch(() => resolve());
        return;
      }
      window.setTimeout(tick, 120);
    };
    tick();
  });
}

const NAV_FLAG = "nayra_nav";

function tookInternalNav() {
  try {
    if (sessionStorage.getItem(NAV_FLAG) !== "1") return false;
    sessionStorage.removeItem(NAV_FLAG);
    return true;
  } catch (e) {
    return false;
  }
}

function markInternalNav() {
  try { sessionStorage.setItem(NAV_FLAG, "1"); } catch (e) { /* ignore */ }
}

function dismissBootScreen(immediate) {
  const screen = document.getElementById("bootScreen");
  document.body.classList.remove("is-booting");
  document.documentElement.classList.add("page-ready");
  document.documentElement.classList.remove("from-nav");
  if (!screen) return;
  screen.setAttribute("aria-busy", "false");
  if (immediate || prefersReducedMotion()) {
    screen.remove();
    return;
  }
  screen.classList.add("is-done");
  window.setTimeout(() => screen.remove(), 420);
}

async function revealPage({ waitForShopPhotos = false } = {}) {
  try {
    if (waitForShopPhotos) {
      ensureBootScreen();
      document.body.classList.add("is-booting");
      await loadCatalogue().catch(() => {});
      await new Promise((resolve) => window.setTimeout(resolve, prefersReducedMotion() ? 40 : 120));
      await waitForPhotos({ timeoutMs: prefersReducedMotion() ? 1000 : 9000 });
    }
  } finally {
    dismissBootScreen(!waitForShopPhotos);
  }
}

function sameDocumentNav(url) {
  return url.pathname === location.pathname
    && url.search === location.search
    && url.hash !== location.hash;
}

function leaveTo(url) {
  if (document.body.classList.contains("is-leaving")) return;
  markInternalNav();
  if (prefersReducedMotion()) {
    location.href = url;
    return;
  }
  document.body.classList.add("is-leaving");
  window.setTimeout(() => { location.href = url; }, 140);
}

function initPageTransitions() {
  document.documentElement.classList.add("page-pending");
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (e) { return; }
    if (url.origin !== location.origin) return;
    if (sameDocumentNav(url)) return;
    if (!/\.html?$/i.test(url.pathname) && !/\/$/.test(url.pathname)) return;
    if (url.href === location.href) return;
    event.preventDefault();
    leaveTo(url.href);
  });
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.method && form.method.toLowerCase() !== "get") return;
    if (form.target === "_blank") return;
    let url;
    try { url = new URL(form.action || location.href, location.href); } catch (e) { return; }
    if (url.origin !== location.origin) return;
    event.preventDefault();
    const data = new FormData(form);
    const params = new URLSearchParams(data);
    url.search = params.toString();
    leaveTo(url.href);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page || "";
  const fromInternal = tookInternalNav();
  const shopPhotoPage = page === "home" || page === "categories";
  const showBoot = shopPhotoPage && !fromInternal;
  if (page !== "admin" && page !== "photos") initPageTransitions();
  if (fromInternal) {
    document.documentElement.classList.add("from-nav", "page-ready");
    dismissBootScreen(true);
  } else if (showBoot) {
    ensureBootScreen();
    document.body.classList.add("is-booting");
  }
  renderHeader(page);
  renderFooter();
  renderAppBar(page);
  renderWaFloat();
  window.addEventListener("hashchange", () => {
    renderAppBar(page);
    focusCatalogueSearch();
  });
  const start = PAGE_INIT[page];
  if (start) start();
  if (page !== "admin" && page !== "photos") {
    trackShopVisit();
    document.addEventListener("click", trackShopClick);
  }
  loadCatalogue().then(() => {
    renderFooter();
    if (document.getElementById("catTiles")) renderCategoryTiles("catTiles");
  });
  if (page === "admin" || page === "photos") {
    document.documentElement.classList.add("page-ready");
  } else if (fromInternal) {
    document.documentElement.classList.add("page-ready");
  } else {
    revealPage({ waitForShopPhotos: showBoot });
  }
});
