/* ============================================================
   NAYRA BEAUTY — shared chrome (header, footer, WhatsApp float)
   Keeping nav/footer in one place means updating the shop's
   phone number or hours in config.js updates every page.
   ============================================================ */

const NAV_ITEMS = [
  { href: "index.html", label: "Home", key: "home" },
  { href: "about.html", label: "About", key: "about" },
  { href: "category.html", label: "Categories", key: "categories" },
  { href: "location.html", label: "Visit Us", key: "location" },
  { href: "delivery-returns.html", label: "Delivery & Returns", key: "delivery" },
  { href: "contact.html", label: "Contact", key: "contact" },
];

function brandMark(size = 34) {
  return `<span class="brand-mark" style="width:${size}px;height:${size}px"><img src="assets/img/logo.jpg" alt="Nayra Beauty logo"></span>`;
}

function renderHeader(activeKey) {
  const el = document.getElementById("site-header");
  if (!el) return;
  el.innerHTML = `
    <div class="nav">
      <a href="index.html" class="brand">
        ${brandMark(34)}
        <span class="brand-name">Nayra <em>Beauty</em></span>
      </a>
      <button class="nav-toggle" id="navToggle" aria-label="Open menu" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
      <ul class="nav-links" id="navLinks">
        ${NAV_ITEMS.map(
          (i) => `<li><a href="${i.href}" class="${i.key === activeKey ? "active" : ""}">${i.label}</a></li>`
        ).join("")}
        <li>
          <a class="nav-cta" href="tel:${STORE.callNumber}">
            ${callIcon(16)} <span class="txt">Contact Us</span>
          </a>
        </li>
      </ul>
    </div>`;

  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  toggle.addEventListener("click", () => {
    const isOpen = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.innerHTML = `
    <div class="container footer-grid">
      <div>
        <div class="brand" style="margin-bottom:14px;">
          ${brandMark(30)}
          <span class="brand-name" style="color:#fff;">Nayra <em style="color:var(--marigold)">Beauty</em></span>
        </div>
        <p>${STORE.tagline}. Drop by the shop or say hello on WhatsApp — we usually reply within the hour.</p>
      </div>
      <div>
        <h4>Shop</h4>
        <ul class="footer-links">
          ${CATEGORIES.map((c) => `<li><a href="category.html?cat=${c.slug}">${c.label}</a></li>`).join("")}
        </ul>
      </div>
      <div>
        <h4>Store</h4>
        <ul class="footer-links">
          <li><a href="about.html">About the store</a></li>
          <li><a href="location.html">Location &amp; hours</a></li>
          <li><a href="delivery-returns.html">Delivery &amp; returns</a></li>
          <li><a href="contact.html">Contact</a></li>
        </ul>
      </div>
      <div>
        <h4>Reach us</h4>
        <ul class="footer-links">
          <li><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp: ${STORE.phoneDisplay}</a></li>
          <li><a href="tel:${STORE.callNumber}">Call: ${STORE.phoneDisplay}</a></li>
          <li><a href="${STORE.mapsUrl}" target="_blank" rel="noopener">Get directions</a></li>
          <li><a href="${STORE.instagram}" target="_blank" rel="noopener">Instagram</a></li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© <span id="year"></span> ${STORE.name}. All products subject to availability in store.</span>
      <span>${STORE.address}</span>
    </div>`;
  document.getElementById("year").textContent = new Date().getFullYear();
}

function renderWaFloat() {
  const el = document.getElementById("wa-float");
  if (!el) return;
  el.innerHTML = `<a class="wa-float" href="${waLink("Hi Nayra Beauty! I have a question.")}" target="_blank" rel="noopener">${waIcon(20)} Chat on WhatsApp</a>`;
}

function callIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.5 21 3 13.5 3 4c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1L6.6 10.8Z" fill="currentColor"/>
  </svg>`;
}

function waIcon(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.06-1.33A10 10 0 1 0 12 2Z" fill="#0b3b1e" opacity=".08"/>
    <path d="M17 14.3c-.3-.15-1.8-.9-2.1-1-.28-.1-.48-.15-.68.15-.2.3-.78 1-.96 1.2-.17.2-.35.22-.65.07-.3-.15-1.24-.46-2.36-1.47-.87-.78-1.46-1.74-1.63-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.68-1.64-.94-2.25-.25-.6-.5-.5-.68-.51h-.58c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.62.71.23 1.36.2 1.87.12.57-.09 1.8-.73 2.05-1.44.25-.71.25-1.31.17-1.44-.07-.13-.27-.2-.57-.35Z" fill="currentColor" stroke="currentColor" stroke-width=".5"/>
  </svg>`;
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page || "";
  renderHeader(page);
  renderFooter();
  renderWaFloat();
});
