/* Phone photo page — native camera/gallery via file inputs, Apps Script doPost. */

const ID_KEY = "nayra_up_id";
const PASS_KEY = "nayra_up_pass";
const REMEMBER_KEY = "nayra_up_remember";

let board = null;
let shopId = "";
let shopPass = "";
let photoView = "product";
let uploadQueue = 0;
let pendingCards = [];

function esc(value) {
  return String(value || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function say(text) {
  document.getElementById("msg").textContent = text || "";
}

function selectedCategory() {
  return document.getElementById("category").value;
}

function selectedProduct() {
  return document.getElementById("product").value;
}

function scriptUrl() {
  return String(STORE.catalogueJsonUrl || "").trim();
}

function currentProduct() {
  return (board.products || []).find((product) => product.id === selectedProduct()) || null;
}

async function api(action, extra) {
  const url = scriptUrl();
  if (!url) throw new Error("Set catalogueJsonUrl in assets/js/config.js.");
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({
        action,
        id: shopId,
        password: shopPass,
      }, extra || {})),
      redirect: "follow",
    });
  } catch (err) {
    throw new Error("Could not reach the shop script. Check the internet connection and catalogueJsonUrl.");
  }
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error("The shop script did not answer. Paste the latest Code.gs into Apps Script and deploy a new version.");
  }
  if (!data || data.ok === false) {
    throw new Error((data && data.error) || "The request failed.");
  }
  return data;
}

function fillCategories() {
  const select = document.getElementById("category");
  const current = select.value;
  select.innerHTML = (board.categories || []).map((category) => (
    `<option value="${esc(category.slug)}">${esc(category.label)}</option>`
  )).join("");
  if (current) select.value = current;
}

function fillProducts() {
  const select = document.getElementById("product");
  const current = select.value;
  const products = (board.products || []).filter((product) => product.category === selectedCategory());
  select.innerHTML = products.map((product) => (
    `<option value="${esc(product.id)}">${esc(`${product.id} | ${product.name}`)}</option>`
  )).join("");
  if (current && [...select.options].some((option) => option.value === current)) {
    select.value = current;
  }
}

function syncViewChrome() {
  const productFields = document.getElementById("productFields");
  const captureRow = document.getElementById("captureRow");
  const heading = document.getElementById("photosHeading");
  const orderHint = document.getElementById("orderHint");
  productFields.hidden = photoView === "all";
  captureRow.hidden = photoView !== "product";
  orderHint.hidden = photoView !== "product";
  if (photoView === "all") heading.textContent = "All photos";
  else if (photoView === "category") heading.textContent = "Photos in this category";
  else heading.textContent = "Photos for this product";
}

function listedPhotos() {
  const slug = selectedCategory();
  const productId = selectedProduct();
  const rows = [];
  (board.products || []).forEach((product) => {
    if (photoView === "category" && product.category !== slug) return;
    if (photoView === "product" && product.id !== productId) return;
    (product.photos || []).forEach((url, index) => {
      rows.push({
        productId: product.id,
        productName: product.name,
        category: product.category,
        url,
        index,
        total: (product.photos || []).length,
      });
    });
  });
  return rows;
}

function pendingHtml() {
  return pendingCards.map((item) => (
    `<article class="card is-pending">` +
    `<span class="badge is-pending">${esc(item.label)}</span>` +
    `<img src="${esc(item.preview)}" alt="">` +
    `<p>${esc(item.productName || "Selected product")}</p>` +
    `<p class="meta">Saving…</p>` +
    `</article>`
  )).join("");
}

function cardHtml(row) {
  const canOrder = photoView === "product";
  const orderButtons = canOrder
    ? `<div class="order-row">` +
      `<button type="button" class="ghost" data-act="up" data-id="${esc(row.productId)}" data-url="${esc(row.url)}" ${row.index === 0 ? "disabled" : ""}>Move up</button>` +
      `<button type="button" class="ghost" data-act="down" data-id="${esc(row.productId)}" data-url="${esc(row.url)}" ${row.index >= row.total - 1 ? "disabled" : ""}>Move down</button>` +
      `</div>`
    : "";
  return (
    `<article class="card">` +
    `<span class="badge">${esc(canOrder ? `#${row.index + 1}` : row.productId)}</span>` +
    `<img src="${esc(row.url)}" alt="">` +
    `<p>${esc(row.productName)}</p>` +
    `<p class="meta">${esc(canOrder ? `Website order ${row.index + 1} of ${row.total}` : row.category)}</p>` +
    `<div class="actions">` +
    orderButtons +
    `<button type="button" class="ghost" data-act="cover" data-url="${esc(row.url)}">Set as cover</button>` +
    `<button type="button" class="danger" data-act="delete" data-id="${esc(row.productId)}" data-url="${esc(row.url)}">Delete</button>` +
    `</div></article>`
  );
}

function draw() {
  syncViewChrome();
  const slug = selectedCategory();
  const cover = board.covers && board.covers[slug];
  const image = document.getElementById("coverImg");
  const empty = document.getElementById("coverEmpty");
  if (cover) {
    image.hidden = false;
    image.src = cover;
    empty.hidden = true;
  } else {
    image.hidden = true;
    image.removeAttribute("src");
    empty.hidden = false;
  }

  const rows = listedPhotos();
  const emptyCopy = photoView === "product"
    ? "No photos for this product yet."
    : photoView === "category"
      ? "No photos in this category yet."
      : "No photos yet.";
  const saved = rows.map(cardHtml).join("");
  const pending = photoView === "product" ? pendingHtml() : "";
  const html = pending + saved;
  document.getElementById("photos").innerHTML = html || `<p>${emptyCopy}</p>`;
}

function statusLine() {
  if (uploadQueue > 0) {
    say(`Saving ${uploadQueue} photo${uploadQueue === 1 ? "" : "s"}… You can take the next one now.`);
  }
}

async function refresh(message) {
  board = await api("data");
  fillCategories();
  fillProducts();
  draw();
  if (uploadQueue > 0) statusLine();
  else say(message || "");
}

function shrink(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const max = 1000;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          name: "photo.jpg",
          mime: "image/jpeg",
          data: canvas.toDataURL("image/jpeg", 0.72).split(",")[1],
          preview: canvas.toDataURL("image/jpeg", 0.6),
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadOne(file, productId, productName) {
  const ticket = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label: "Saving",
    preview: "",
    productName,
  };
  uploadQueue += 1;
  statusLine();
  try {
    const payload = await shrink(file);
    ticket.preview = payload.preview;
    pendingCards.unshift(ticket);
    draw();
    await api("upload", {
      productId,
      file: { name: payload.name, mime: payload.mime, data: payload.data },
    });
  } finally {
    pendingCards = pendingCards.filter((item) => item.id !== ticket.id);
    uploadQueue = Math.max(0, uploadQueue - 1);
  }
}

async function uploadList(fileList) {
  const files = Array.prototype.slice.call(fileList || []);
  if (!files.length) {
    say("Choose at least one photo.");
    return;
  }
  if (photoView !== "product") {
    say("Switch to Selected product only, then take or choose a photo.");
    return;
  }
  const product = currentProduct();
  if (!product) {
    say("Choose a product first, then take or choose a photo.");
    return;
  }
  const jobs = files.map((file) => uploadOne(file, product.id, product.name));
  try {
    await Promise.all(jobs);
    await refresh(files.length === 1 ? "Saved." : `${files.length} photos saved.`);
  } catch (err) {
    try { await refresh(""); } catch (e) { draw(); }
    say(err && err.message ? err.message : "That photo could not be saved.");
    statusLine();
  }
}

function reorderLocal(productId, url, direction) {
  const product = (board.products || []).find((item) => item.id === productId);
  if (!product || !product.photos) return null;
  const photos = product.photos.slice();
  const index = photos.findIndex((item) => item === url);
  if (index < 0) return null;
  const next = direction === "up" ? index - 1 : index + 1;
  if (next < 0 || next >= photos.length) return photos;
  const swap = photos[next];
  photos[next] = photos[index];
  photos[index] = swap;
  product.photos = photos;
  return photos;
}

async function movePhoto(productId, url, direction, button) {
  const photos = reorderLocal(productId, url, direction);
  if (!photos) return;
  draw();
  button.disabled = true;
  say("Saving photo order…");
  try {
    await api("reorder", { productId, urls: photos });
    await refresh("Website photo order saved.");
  } catch (err) {
    try { await refresh(""); } catch (e) { /* keep local draw */ }
    say(err && err.message ? err.message : "The photo order could not be saved. Paste the latest Code.gs and deploy a new web app version.");
  }
}

function openStudio() {
  document.getElementById("gate").hidden = true;
  document.getElementById("studio").hidden = false;
  refresh("").catch((err) => say(err && err.message ? err.message : "The photos could not be loaded."));
}

function clearSavedSignIn() {
  try {
    sessionStorage.removeItem(ID_KEY);
    sessionStorage.removeItem(PASS_KEY);
  } catch (e) { /* ignore */ }
  try {
    localStorage.removeItem(ID_KEY);
    localStorage.removeItem(PASS_KEY);
    localStorage.removeItem(REMEMBER_KEY);
  } catch (e) { /* ignore */ }
}

function saveSignIn(remember) {
  try {
    sessionStorage.setItem(ID_KEY, shopId);
    sessionStorage.setItem(PASS_KEY, shopPass);
  } catch (e) { /* ignore */ }
  try {
    if (remember) {
      localStorage.setItem(ID_KEY, shopId);
      localStorage.setItem(PASS_KEY, shopPass);
      localStorage.setItem(REMEMBER_KEY, "1");
    } else {
      localStorage.removeItem(ID_KEY);
      localStorage.removeItem(PASS_KEY);
      localStorage.removeItem(REMEMBER_KEY);
    }
  } catch (e) { /* ignore */ }
}

function loadSavedSignIn() {
  let remember = false;
  try { remember = localStorage.getItem(REMEMBER_KEY) === "1"; } catch (e) { /* ignore */ }
  document.getElementById("rememberMe").checked = remember;
  try {
    if (remember) {
      shopId = localStorage.getItem(ID_KEY) || "";
      shopPass = localStorage.getItem(PASS_KEY) || "";
    }
    if (!shopId || !shopPass) {
      shopId = sessionStorage.getItem(ID_KEY) || "";
      shopPass = sessionStorage.getItem(PASS_KEY) || "";
    }
  } catch (e) { /* ignore */ }
  if (shopId) document.getElementById("shopId").value = shopId;
  if (shopPass) document.getElementById("shopPass").value = shopPass;
}

async function signIn() {
  shopId = document.getElementById("shopId").value.trim();
  shopPass = document.getElementById("shopPass").value;
  const remember = document.getElementById("rememberMe").checked;
  document.getElementById("signIn").disabled = true;
  say("Signing in…");
  try {
    await api("check");
    saveSignIn(remember);
    openStudio();
  } catch (err) {
    say(err && err.message ? err.message : "That id or password is not right.");
  } finally {
    document.getElementById("signIn").disabled = false;
  }
}

function bindUi() {
  document.getElementById("signIn").onclick = signIn;
  document.querySelectorAll('input[name="photoView"]').forEach((input) => {
    input.onchange = () => {
      photoView = input.value;
      draw();
    };
  });
  document.getElementById("category").onchange = () => {
    fillProducts();
    draw();
  };
  document.getElementById("product").onchange = () => draw();
  document.getElementById("gallery").onchange = (event) => {
    uploadList(event.target.files);
    event.target.value = "";
  };
  document.getElementById("camera").onchange = (event) => {
    uploadList(event.target.files);
    event.target.value = "";
  };
  document.getElementById("camera").addEventListener("click", (event) => {
    if (photoView !== "product") {
      event.preventDefault();
      say("Switch to Selected product only, then take a photo.");
      return;
    }
    if (!selectedProduct()) {
      event.preventDefault();
      say("Choose a product first, then take a photo.");
    }
  });
  document.getElementById("gallery").addEventListener("click", (event) => {
    if (photoView !== "product") {
      event.preventDefault();
      say("Switch to Selected product only, then choose photos.");
      return;
    }
    if (!selectedProduct()) {
      event.preventDefault();
      say("Choose a product first, then choose photos.");
    }
  });
  document.getElementById("photos").onclick = async (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const url = button.getAttribute("data-url");
    const act = button.getAttribute("data-act");
    try {
      if (act === "up" || act === "down") {
        await movePhoto(button.getAttribute("data-id"), url, act, button);
        return;
      }
      if (act === "cover") {
        button.disabled = true;
        say("Saving the cover…");
        await api("cover", { category: selectedCategory(), url });
        await refresh("Cover saved.");
        return;
      }
      if (act === "delete") {
        if (!confirm("Remove this photo?")) return;
        button.disabled = true;
        say("Removing…");
        await api("delete", { productId: button.getAttribute("data-id"), url });
        await refresh("Photo removed.");
      }
    } catch (err) {
      button.disabled = false;
      say(err && err.message ? err.message : "That change could not be saved.");
    }
  };
}

async function start() {
  bindUi();
  loadSavedSignIn();
  syncViewChrome();
  if (!scriptUrl()) {
    say("Set catalogueJsonUrl in assets/js/config.js, then open this page again.");
    return;
  }
  if (shopId && shopPass) {
    say("Signing in…");
    try {
      await api("check");
      openStudio();
    } catch (err) {
      shopPass = "";
      clearSavedSignIn();
      say(err && err.message ? err.message : "Sign in to add or remove photos.");
    }
  } else {
    say("Sign in to add or remove photos.");
  }
}

start();
