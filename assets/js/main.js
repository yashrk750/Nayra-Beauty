/* ============================================================
   NAYRA BEAUTY — shared header, footer, and page setup
   ============================================================ */

const NAV_ITEMS = [
  { href: "index.html", label: "Home", key: "home" },
  { href: "about.html", label: "About", key: "about" },
  { href: "category.html", label: "Categories", key: "categories" },
  { href: "location.html", label: "Visit Us", key: "location" },
  { href: "delivery-returns.html", label: "Delivery & Returns", key: "delivery" },
  { href: "contact.html", label: "Contact", key: "contact" },
];

function brandMark(size = 36) {
  return `<span class="brand-mark" style="width:${size}px;height:${size}px"><img src="assets/img/logo.jpg" alt=""><span class="brand-fallback" aria-hidden="true">N</span></span>`;
}

function bindBrandImages(root) {
  root.querySelectorAll(".brand-mark img").forEach((img) => {
    img.addEventListener("error", () => img.remove());
  });
}

function callIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.5 21 3 13.5 3 4c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1L6.6 10.8Z" fill="currentColor"/></svg>`;
}

function waIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.06-1.33A10 10 0 1 0 12 2Z" fill="currentColor" opacity=".18"/><path d="M17 14.3c-.3-.15-1.8-.9-2.1-1-.28-.1-.48-.15-.68.15-.2.3-.78 1-.96 1.2-.17.2-.35.22-.65.07-.3-.15-1.24-.46-2.36-1.47-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.68-1.64-.94-2.25-.25-.6-.5-.5-.68-.51h-.58c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.62.71.23 1.36.2 1.87.12.57-.09 1.8-.73 2.05-1.44.25-.71.25-1.31.17-1.44-.07-.13-.27-.2-.57-.35Z" fill="currentColor"/></svg>`;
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
      <button class="nav-toggle" id="navToggle" aria-label="Open menu" aria-expanded="false" aria-controls="navLinks">
        <span></span><span></span><span></span>
      </button>
      <ul class="nav-links" id="navLinks">
        ${NAV_ITEMS.map((item) => `<li><a href="${item.href}" ${item.key === activeKey ? 'class="active" aria-current="page"' : ""}>${item.label}</a></li>`).join("")}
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
          ${CATEGORIES.map((category) => `<li><a href="category.html?cat=${encodeURIComponent(category.slug)}">${escapeHtml(category.label)}</a></li>`).join("")}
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

function renderWaFloat() {
  const el = document.getElementById("wa-float");
  if (!el) return;
  el.innerHTML = `<a class="wa-float" href="${waLink("Hi Nayra Beauty! I have a question.")}" target="_blank" rel="noopener">${waIcon(20)} <span>Chat on WhatsApp</span></a>`;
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
  loadCatalogue().then(() => renderCategoryTiles("catTiles"));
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
  list.innerHTML = rows.map(([label, value]) => (
    `<li><span class="k">${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></li>`
  )).join("") + `<li><span class="k">Instagram</span><span><a id="cInsta" target="_blank" rel="noopener">Follow us</a></span></li>`;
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
  const category = CATEGORIES.find((item) => item.slug === new URLSearchParams(location.search).get("cat"));
  const src = category ? categoryImageList(category)[0] : "";
  if (!src) {
    img.hidden = true;
    return;
  }
  img.hidden = false;
  img.src = src;
  img.alt = category.label;
}

function initCategory() {
  setHref("noteWa", waLink("Hi Nayra Beauty! I'm looking for something that might not be on the site — can you check for me?"));
  applyCategoryHeading();
  loadCatalogue().then(showCategoryCover);
  initCatalogueGrid({
    gridId: "productGrid",
    filterBarId: "filterBar",
    searchId: "searchInput",
    resultCountId: "resultCount",
  });
}

const PAGE_INIT = {
  home: initHome,
  about: initAbout,
  categories: initCategory,
  location: initLocation,
  delivery: initDelivery,
  contact: initContact,
};

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page || "";
  renderHeader(page);
  renderFooter();
  renderWaFloat();
  const start = PAGE_INIT[page];
  if (start) start();
});
