/* Phone photo page — talks to Apps Script with doPost (no iframe bridge). */

const ID_KEY = "nayra_up_id";
const PASS_KEY = "nayra_up_pass";
const REMEMBER_KEY = "nayra_up_remember";

let board = null;
let shopId = "";
let shopPass = "";
let cameraStream = null;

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
  if (current) select.value = current;
}

function draw() {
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
  const cards = [];
  (board.products || []).forEach((product) => {
    if (product.category !== slug) return;
    (product.photos || []).forEach((url) => {
      cards.push(
        `<article class="card"><img src="${esc(url)}" alt=""><p>${esc(product.name)}</p>` +
        `<button type="button" class="ghost" data-act="cover" data-url="${esc(url)}">Set as cover</button>` +
        `<button type="button" class="danger" data-act="delete" data-id="${esc(product.id)}" data-url="${esc(url)}">Delete</button></article>`
      );
    });
  });
  document.getElementById("photos").innerHTML = cards.join("") || "<p>No photos in this category yet.</p>";
}

async function refresh(message) {
  board = await api("data");
  fillCategories();
  fillProducts();
  draw();
  say(message || "");
}

function setBusy(on) {
  document.querySelectorAll(".file-btn").forEach((label) => label.classList.toggle("is-off", on));
  document.querySelectorAll("button").forEach((button) => { button.disabled = on; });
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
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function shrinkDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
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
      });
    };
    img.src = dataUrl;
  });
}

async function uploadList(fileList) {
  const files = Array.prototype.slice.call(fileList || []);
  if (!files.length) {
    say("Choose at least one photo.");
    return;
  }
  if (!selectedProduct()) {
    say("Choose a product.");
    return;
  }
  setBusy(true);
  try {
    for (let index = 0; index < files.length; index += 1) {
      say(`Uploading ${index + 1} of ${files.length}…`);
      const payload = await shrink(files[index]);
      await api("upload", { productId: selectedProduct(), file: payload });
    }
    await refresh("Saved.");
  } catch (err) {
    say(err && err.message ? err.message : "That photo could not be saved.");
  } finally {
    setBusy(false);
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
  const video = document.getElementById("live");
  if (video) video.srcObject = null;
  const box = document.getElementById("cameraBox");
  if (box) box.hidden = true;
}

async function openCamera() {
  if (!selectedProduct()) {
    say("Choose a product first.");
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    say("This phone browser cannot open the camera here. Use Choose from gallery after taking a photo in the Camera app.");
    return;
  }
  try {
    stopCamera();
    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 1280 },
      },
    });
    document.getElementById("live").srcObject = cameraStream;
    document.getElementById("cameraBox").hidden = false;
    say("Point at the product, then tap Capture.");
  } catch (err) {
    stopCamera();
    say("The camera could not be opened. Allow camera access, or take a photo in the Camera app and use Choose from gallery.");
  }
}

async function captureFrame() {
  const video = document.getElementById("live");
  if (!video.videoWidth) {
    say("Wait for the camera picture to appear, then tap Capture.");
    return;
  }
  if (!selectedProduct()) {
    say("Choose a product first.");
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  setBusy(true);
  try {
    say("Uploading…");
    const payload = await shrinkDataUrl(canvas.toDataURL("image/jpeg", 0.92));
    await api("upload", { productId: selectedProduct(), file: payload });
    stopCamera();
    await refresh("Saved.");
  } catch (err) {
    say(err && err.message ? err.message : "That photo could not be saved.");
  } finally {
    setBusy(false);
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
  setBusy(true);
  say("Signing in…");
  try {
    await api("check");
    saveSignIn(remember);
    openStudio();
  } catch (err) {
    say(err && err.message ? err.message : "That id or password is not right.");
  } finally {
    setBusy(false);
  }
}

function bindUi() {
  document.getElementById("signIn").onclick = signIn;
  document.getElementById("category").onchange = () => {
    fillProducts();
    draw();
  };
  document.getElementById("gallery").onchange = (event) => {
    uploadList(event.target.files);
    event.target.value = "";
  };
  document.getElementById("cameraBtn").onclick = openCamera;
  document.getElementById("snapBtn").onclick = captureFrame;
  document.getElementById("closeCamBtn").onclick = () => {
    stopCamera();
    say("");
  };
  document.getElementById("photos").onclick = async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const url = button.getAttribute("data-url");
    try {
      if (button.getAttribute("data-act") === "cover") {
        button.disabled = true;
        say("Saving the cover…");
        await api("cover", { category: selectedCategory(), url });
        await refresh("Cover saved.");
        return;
      }
      if (button.getAttribute("data-act") === "delete") {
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
