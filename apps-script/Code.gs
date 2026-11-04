/**
 * Nayra Beauty catalogue endpoint.
 *
 * 1. Open the catalogue Google Sheet.
 * 2. Extensions → Apps Script, paste this file, and save.
 * 3. Deploy → New deployment → Web app.
 *    Execute as: Me
 *    Who has access: Anyone
 * 4. Copy the web app URL into catalogueJsonUrl in assets/js/config.js.
 *
 * The first row must be headers. Required: id, name, category, availability.
 * Optional: tags, note, photos, photo, photo1, photo2, photo3, photo4, photo5.
 * Phone photos: deploy this script as a web app (Execute as Me, access Anyone).
 * Prefer photos.html on the shop website for the camera (it uses doPost).
 * ?page=upload still has gallery and a Take a photo control; the camera may be
 * blocked inside Google's iframe on some phones.
 *
 * Visit counts for admin.html are stored in hidden sheets on this spreadsheet.
 * The admin page is not linked from the shop menu.
 *
 * A pasted https or Drive share link in the photos cell is also used.
 *
 * PHOTO_FOLDER_ID is the id in the folder URL, after /folders/.
 */
var PHOTO_FOLDER_ID = "1Z5SutSoMg-B94l49cbTzCvPc2iin3gTY";
var ALLOWED_CATEGORIES = [
  "purses-bags",
  "bangles",
  "imitation-jewellery",
  "cosmetics",
  "hair-accessories",
  "gift-items",
  "seasonal",
];

var ALLOWED_AVAILABILITY = ["available", "limited", "ask", "soldout"];
var CATEGORY_LABELS = {
  "purses-bags": "Purses & Bags",
  "bangles": "Bangles",
  "imitation-jewellery": "Imitation Jewellery",
  "cosmetics": "Cosmetics",
  "hair-accessories": "Hair Accessories",
  "gift-items": "Gift Items",
  "seasonal": "Seasonal Products",
};

function onOpen() {
  // The script editor has no spreadsheet window, so Run on this function cannot show a menu.
  // Reload the Google Sheet. The menu appears there.
  try {
    SpreadsheetApp.getUi()
      .createMenu("Nayra photos")
      .addItem("Create phone upload form", "setupPhotoForm")
      .addItem("Set shop sign-in", "askAdminGate")
      .addToUi();
  } catch (error) {}
}

function catalogueSheet() {
  var sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var lastColumn = sheets[i].getLastColumn();
    if (!lastColumn) continue;
    var headers = sheets[i].getRange(1, 1, 1, lastColumn).getValues()[0];
    var names = headers.map(function (header) {
      return String(header || "").trim().toLowerCase();
    });
    if (names.indexOf("id") !== -1 && names.indexOf("name") !== -1) return sheets[i];
  }
  return sheets[0];
}

function productChoices() {
  var sheet = catalogueSheet();
  var values = sheet.getDataRange().getValues();
  if (!values.length) return [];
  var headers = values.shift().map(function (header) {
    return String(header || "").trim().toLowerCase();
  });
  var idCol = headers.indexOf("id");
  var nameCol = headers.indexOf("name");
  if (idCol === -1 || nameCol === -1) return [];
  var choices = [];
  values.forEach(function (row) {
    var id = String(row[idCol] || "").trim();
    var name = String(row[nameCol] || "").trim();
    if (id && name) choices.push(id + " | " + name);
  });
  return choices;
}

function setupPhotoForm() {
  var props = PropertiesService.getScriptProperties();
  var formId = props.getProperty("PHOTO_FORM_ID");
  if (formId) {
    try { DriveApp.getFileById(formId).setTrashed(true); } catch (err) { /* the unused form can stay */ }
    props.deleteProperty("PHOTO_FORM_ID");
  }
  if (!productChoices().length) {
    throw new Error("The catalogue sheet needs an id and a name on each product row.");
  }
  var base = "";
  try { base = ScriptApp.getService().getUrl() || ""; } catch (err) { base = ""; }
  if (!base) {
    throw new Error("Deploy the script as a web app first. Execute as Me, and set access to Anyone. Then run setupPhotoForm again.");
  }
  var url = base + "?page=upload";
  Logger.log(url);
  Logger.log("For the camera, open photos.html on the shop website instead of the Apps Script link.");
  try {
    SpreadsheetApp.getUi().alert(
      "Open photos.html on your shop website for gallery and camera.\n\n" +
      "The Apps Script link still opens gallery only:\n\n" + url
    );
  } catch (err) { /* the execution log still has the link */ }
  return url;
}

function bridgePage() {
  var html = [
    "<!DOCTYPE html><html><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Nayra bridge</title></head><body>",
    "<p>Photo bridge</p>",
    "<script>",
    "window.addEventListener('message', function(event){",
    "var msg=event.data;",
    "if(!msg||msg.nayra!==1||!msg.fn||!msg.id) return;",
    "var allowed={checkAdmin:1,getUploadData:1,saveProductPhoto:1,deleteProductPhoto:1,setCategoryCover:1};",
    "if(!allowed[msg.fn]){event.source.postMessage({nayra:1,id:msg.id,ok:false,error:'That action is not allowed.'},event.origin);return;}",
    "var args=Array.isArray(msg.args)?msg.args:[];",
    "google.script.run.withSuccessHandler(function(result){",
    "event.source.postMessage({nayra:1,id:msg.id,ok:true,result:result},event.origin);",
    "}).withFailureHandler(function(err){",
    "event.source.postMessage({nayra:1,id:msg.id,ok:false,error:(err&&err.message)?err.message:'The request failed.'},event.origin);",
    "})[msg.fn].apply(null,args);",
    "});",
    "window.parent.postMessage({nayra:1,ready:true},'*');",
    "</script></body></html>"
  ].join("");
  return HtmlService.createHtmlOutput(html)
    .setTitle("Nayra bridge")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function splitPhotoLinks(value) {
  var text = String(value || "").trim();
  if (!text) return [];
  var urls = [];
  text.split(/\n+/).forEach(function (line) {
    line.split(/,\s*(?=https?:\/\/)/i).forEach(function (part) {
      part = String(part || "").trim();
      if (/^https?:\/\//i.test(part)) urls.push(part);
    });
  });
  return urls;
}

function driveIdFromUrl(url) {
  var text = String(url || "");
  var fromPath = text.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (fromPath) return fromPath[1];
  var fromQuery = text.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return fromQuery ? fromQuery[1] : "";
}

function samePhoto(a, b) {
  if (String(a || "") === String(b || "")) return true;
  var left = driveIdFromUrl(a);
  var right = driveIdFromUrl(b);
  return !!(left && left === right);
}

function categorySlug(value) {
  var text = String(value || "").trim();
  if (!text) return "";
  var lower = text.toLowerCase();
  if (ALLOWED_CATEGORIES.indexOf(lower) !== -1) return lower;
  var keys = Object.keys(CATEGORY_LABELS);
  for (var i = 0; i < keys.length; i++) {
    if (String(CATEGORY_LABELS[keys[i]] || "").toLowerCase() === lower) return keys[i];
  }
  var slug = lower.replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "category";
}

function categoryLabelFor(slug, raw) {
  var text = String(raw || "").trim();
  if (CATEGORY_LABELS[slug] && text.toLowerCase() === slug) return CATEGORY_LABELS[slug];
  return text || CATEGORY_LABELS[slug] || slug;
}

function isCategorySlug(slug) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(slug || ""));
}

function readCovers() {
  var raw = PropertiesService.getScriptProperties().getProperty("CATEGORY_COVERS") || "{}";
  var covers = {};
  try { covers = JSON.parse(raw) || {}; } catch (err) { covers = {}; }
  var clean = {};
  Object.keys(covers).forEach(function (slug) {
    var url = String(covers[slug] || "").trim();
    if (isCategorySlug(slug) && /^https?:\/\//i.test(url)) clean[slug] = url;
  });
  return clean;
}

function sheetRows() {
  var sheet = catalogueSheet();
  var values = sheet.getDataRange().getValues();
  if (!values.length) return { sheet: sheet, headers: [], rows: [] };
  var headers = values.shift().map(function (header) {
    return String(header || "").trim().toLowerCase();
  });
  return { sheet: sheet, headers: headers, rows: values };
}

function listProducts() {
  var table = sheetRows();
  var idCol = table.headers.indexOf("id");
  var nameCol = table.headers.indexOf("name");
  var categoryCol = table.headers.indexOf("category");
  var photoCol = table.headers.indexOf("photos");
  if (photoCol === -1) photoCol = table.headers.indexOf("photo");
  if (idCol === -1 || nameCol === -1) return [];
  var products = [];
  table.rows.forEach(function (row) {
    var id = String(row[idCol] || "").trim();
    var name = String(row[nameCol] || "").trim();
    if (!id || !name) return;
    var rawCategory = categoryCol === -1 ? "" : String(row[categoryCol] || "").trim();
    products.push({
      id: id,
      name: name,
      category: categorySlug(rawCategory),
      categoryLabel: categoryLabelFor(categorySlug(rawCategory), rawCategory),
      photos: photoCol === -1 ? [] : splitPhotoLinks(row[photoCol]),
    });
  });
  return products;
}

function listCategories(products) {
  var seen = {};
  var extras = [];
  (products || []).forEach(function (product) {
    var slug = product.category;
    if (!slug || seen[slug]) return;
    seen[slug] = product.categoryLabel || categoryLabelFor(slug, slug);
    if (ALLOWED_CATEGORIES.indexOf(slug) === -1) extras.push(slug);
  });
  var ordered = [];
  ALLOWED_CATEGORIES.forEach(function (slug) {
    if (seen[slug]) ordered.push({ slug: slug, label: seen[slug] });
  });
  extras.forEach(function (slug) {
    ordered.push({ slug: slug, label: seen[slug] });
  });
  if (!ordered.length) {
    return ALLOWED_CATEGORIES.map(function (slug) {
      return { slug: slug, label: CATEGORY_LABELS[slug] || slug };
    });
  }
  return ordered;
}

function adminKey(id, password) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(id || "") + "\n" + String(password || ""), Utilities.Charset.UTF_8);
  return bytes.map(function (byte) {
    var value = (byte + 256) % 256;
    return (value < 16 ? "0" : "") + value.toString(16);
  }).join("");
}

function adminGate() {
  return String(PropertiesService.getScriptProperties().getProperty("ADMIN_GATE") || "").toLowerCase();
}

function adminAllowed(key) {
  var gate = adminGate();
  return /^[a-f0-9]{64}$/.test(gate) && String(key || "").toLowerCase() === gate;
}

function assertAdmin(id, password) {
  var gate = adminGate();
  if (!/^[a-f0-9]{64}$/.test(gate)) throw new Error("Sign in is not ready yet.");
  if (adminKey(String(id || "").trim(), String(password || "")) !== gate) throw new Error("That id or password is not right.");
}

function checkAdmin(id, password) {
  assertAdmin(id, password);
  return { ok: true };
}

function saveAdminGate(id, password) {
  id = String(id || "").trim();
  password = String(password || "");
  if (!id || !password) throw new Error("Enter both an id and a password.");
  PropertiesService.getScriptProperties().setProperty("ADMIN_GATE", adminKey(id, password));
}

function setAdminGate() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("ADMIN_SETUP_ID");
  var password = props.getProperty("ADMIN_SETUP_PASS");
  if (!id || !password) {
    throw new Error("In Project settings, open Script properties. Add ADMIN_SETUP_ID and ADMIN_SETUP_PASS, then run setAdminGate again. Those two are removed after the sign-in is saved. Deploy a new web app version after that.");
  }
  saveAdminGate(id, password);
  props.deleteProperty("ADMIN_SETUP_ID");
  props.deleteProperty("ADMIN_SETUP_PASS");
  Logger.log("Sign-in saved. Deploy a new web app version.");
}

function askAdminGate() {
  var ui = SpreadsheetApp.getUi();
  var id = ui.prompt("Shop sign-in", "New id", ui.ButtonSet.OK_CANCEL);
  if (id.getSelectedButton() !== ui.Button.OK) return;
  var password = ui.prompt("Shop sign-in", "New password", ui.ButtonSet.OK_CANCEL);
  if (password.getSelectedButton() !== ui.Button.OK) return;
  saveAdminGate(id.getResponseText(), password.getResponseText());
  ui.alert("Sign-in saved. Deploy a new web app version, then use this id and password.");
}

function getUploadData() {
  var products = listProducts();
  return { categories: listCategories(products), covers: readCovers(), products: products };
}

function photoFolder() {
  var folder = DriveApp.getRootFolder();
  try { if (PHOTO_FOLDER_ID) folder = DriveApp.getFolderById(PHOTO_FOLDER_ID); } catch (err) { /* keep the photo in My Drive */ }
  return folder;
}

function saveProductPhoto(id, password, productId, file) {
  assertAdmin(id, password);
  productId = String(productId || "").trim();
  if (!productId) throw new Error("Choose a product.");
  if (!file || !file.data) throw new Error("Choose a photo.");
  var mime = String(file.mime || "image/jpeg").toLowerCase();
  if (["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].indexOf(mime) === -1) throw new Error("Use a JPEG, PNG, or WEBP photo.");
  if (String(file.data).length > 7000000) throw new Error("That photo is too large. Choose one under about 5 MB.");
  var safeName = String(file.name || "photo.jpg").replace(/[^\w.\-]+/g, "-").slice(0, 80);
  var blob = Utilities.newBlob(Utilities.base64Decode(file.data), mime, safeName);
  var created = photoFolder().createFile(blob);
  try { created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { /* share the file from Drive if this is blocked */ }
  var url = "https://lh3.googleusercontent.com/d/" + created.getId() + "=w1200";
  appendPhotosToRow(productId, [url]);
  return { url: url };
}

function deleteProductPhoto(id, password, productId, url) {
  assertAdmin(id, password);
  productId = String(productId || "").trim();
  url = String(url || "").trim();
  if (!productId || !url) throw new Error("Choose a photo to remove.");
  var table = sheetRows();
  var idCol = table.headers.indexOf("id");
  var photoCol = table.headers.indexOf("photos");
  if (photoCol === -1) photoCol = table.headers.indexOf("photo");
  if (idCol === -1 || photoCol === -1) throw new Error("The sheet needs id and photos columns.");
  for (var r = 0; r < table.rows.length; r++) {
    if (String(table.rows[r][idCol] || "").trim().toLowerCase() !== productId.toLowerCase()) continue;
    var kept = splitPhotoLinks(table.rows[r][photoCol]).filter(function (link) { return !samePhoto(link, url); });
    table.sheet.getRange(r + 2, photoCol + 1).setValue(kept.join("\n"));
    var fileId = driveIdFromUrl(url);
    if (fileId && /^https:\/\/(lh3\.googleusercontent\.com|drive\.google\.com)\//i.test(url)) {
      try { DriveApp.getFileById(fileId).setTrashed(true); } catch (err) { /* the link is already gone from the sheet */ }
    }
    var covers = readCovers();
    var changed = false;
    Object.keys(covers).forEach(function (slug) {
      if (samePhoto(covers[slug], url)) { delete covers[slug]; changed = true; }
    });
    if (changed) PropertiesService.getScriptProperties().setProperty("CATEGORY_COVERS", JSON.stringify(covers));
    return { removed: true };
  }
  throw new Error("That product was not found.");
}

function setCategoryCover(id, password, category, url) {
  assertAdmin(id, password);
  category = categorySlug(category);
  url = String(url || "").trim();
  if (!isCategorySlug(category)) throw new Error("Choose a category.");
  if (!/^https:\/\/.{8,500}$/i.test(url)) throw new Error("Choose a photo to use as the cover.");
  var covers = readCovers();
  covers[category] = url;
  PropertiesService.getScriptProperties().setProperty("CATEGORY_COVERS", JSON.stringify(covers));
  return { covers: covers };
}

function reorderProductPhotos(id, password, productId, urls) {
  assertAdmin(id, password);
  productId = String(productId || "").trim();
  if (!productId) throw new Error("Choose a product.");
  if (!urls || !urls.length) throw new Error("Choose the photo order.");
  var ordered = [];
  var seen = {};
  for (var i = 0; i < urls.length; i++) {
    var link = String(urls[i] || "").trim();
    if (!link || seen[link]) continue;
    if (!/^https:\/\/.{8,500}$/i.test(link)) continue;
    seen[link] = true;
    ordered.push(link);
  }
  if (!ordered.length) throw new Error("Choose the photo order.");
  var table = sheetRows();
  var idCol = table.headers.indexOf("id");
  var photoCol = table.headers.indexOf("photos");
  if (photoCol === -1) photoCol = table.headers.indexOf("photo");
  if (idCol === -1 || photoCol === -1) throw new Error("The sheet needs id and photos columns.");
  for (var r = 0; r < table.rows.length; r++) {
    if (String(table.rows[r][idCol] || "").trim().toLowerCase() !== productId.toLowerCase()) continue;
    var existing = splitPhotoLinks(table.rows[r][photoCol]);
    var next = [];
    ordered.forEach(function (url) {
      for (var e = 0; e < existing.length; e++) {
        if (samePhoto(existing[e], url)) {
          next.push(existing[e]);
          existing.splice(e, 1);
          break;
        }
      }
    });
    existing.forEach(function (url) { next.push(url); });
    table.sheet.getRange(r + 2, photoCol + 1).setValue(next.join("\n"));
    return { photos: next };
  }
  throw new Error("That product was not found.");
}

function uploadPage() {
  var html = [
    "<!DOCTYPE html><html><head><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
    "<style>",
    "body{margin:0;font-family:sans-serif;background:#F6F3EE;color:#10233F}",
    "main{max-width:36rem;margin:0 auto;padding:24px 16px 64px}",
    "h1{font-size:1.6rem;margin:0 0 8px} h2{font-size:1.05rem;margin:22px 0 8px}",
    "p{line-height:1.5} label{display:block;font-weight:600;margin-top:18px}",
    "select,button,input{width:100%;font-size:16px;padding:12px;border-radius:10px;box-sizing:border-box}",
    "input{border:1px solid #E4DDD4;background:#fff;margin-top:8px}",
    "select{border:1px solid #E4DDD4;background:#fff}",
    "button{margin-top:8px;border:0;background:#10233F;color:#fff}",
    "button:disabled{opacity:.6}",
    ".row{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
    ".file-btn{position:relative;display:flex;align-items:center;justify-content:center;min-height:48px;margin-top:8px;border-radius:10px;background:#10233F;color:#fff;font-size:16px;font-weight:600;text-align:center;overflow:hidden}",
    ".file-btn input{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:32px;cursor:pointer}",
    ".file-btn.is-off{opacity:.6;pointer-events:none}",
    ".remember{display:flex;align-items:center;gap:10px;margin-top:14px;font-weight:600}",
    ".remember input{width:auto;margin:0}",
    "#coverImg{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:#10233F;display:block}",
    "#coverImg[hidden],#coverEmpty[hidden]{display:none}",
    ".grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
    ".card{background:#fff;border:1px solid #E4DDD4;border-radius:12px;overflow:hidden}",
    ".card img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#10233F}",
    ".card p{margin:8px 10px 0;font-size:13px}",
    ".card button{width:calc(100% - 20px);margin:8px 10px}",
    ".card .ghost{background:#fff;color:#10233F;border:1px solid #E4DDD4}",
    ".card .danger{background:#fff;color:#8A2E2E;border:1px solid #E4DDD4}",
    "#msg{min-height:1.5em}",
    "</style></head><body><main>",
    "<h1>Category photos</h1>",
    "<p>Sign in, then pick a category and a product. Use the gallery, or take a photo. If Take a photo does nothing on this Google page, open <code>photos.html</code> on the shop website instead.</p>",
    "<div id=\"gate\">",
    "<label for=\"shopId\">Id</label><input id=\"shopId\" autocomplete=\"username\">",
    "<label for=\"shopPass\">Password</label><input id=\"shopPass\" type=\"password\" autocomplete=\"current-password\">",
    "<label class=\"remember\" for=\"rememberMe\"><input id=\"rememberMe\" type=\"checkbox\"> Remember me on this phone</label>",
    "<button id=\"signIn\" type=\"button\">Sign in</button>",
    "</div>",
    "<div id=\"studio\" hidden>",
    "<label for=\"category\">Category</label><select id=\"category\"></select>",
    "<h2>Category cover</h2><img id=\"coverImg\" alt=\"\" hidden><p id=\"coverEmpty\">No cover yet. Use Set as cover on a photo below.</p>",
    "<label for=\"product\">Product</label><select id=\"product\"></select>",
    "<div class=\"row\">",
    "<label class=\"file-btn\">Choose from gallery<input id=\"gallery\" type=\"file\" accept=\"image/*\" multiple></label>",
    "<label class=\"file-btn\">Take a photo<input id=\"camera\" type=\"file\" accept=\"image/jpeg,image/png,image/webp\" capture=\"environment\"></label>",
    "</div>",
    "<p>If Take a photo does nothing here, use the shop website page <code>photos.html</code> instead. Google often blocks the camera inside this page.</p>",
    "<h2>Photos in this category</h2><div id=\"photos\" class=\"grid\"></div>",
    "</div><p id=\"msg\"></p>",
    "<script>",
    "var board=null, shopId='', shopPass='';",
    "var ID_KEY='nayra_up_id', PASS_KEY='nayra_up_pass', REMEMBER_KEY='nayra_up_remember';",
    "function esc(value){return String(value||'').replace(/[&<>\"]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[ch];});}",
    "function say(text){document.getElementById('msg').textContent=text||'';}",
    "function selectedCategory(){return document.getElementById('category').value;}",
    "function selectedProduct(){return document.getElementById('product').value;}",
    "function fillCategories(){",
    "var select=document.getElementById('category');",
    "var current=select.value;",
    "select.innerHTML=board.categories.map(function(category){return '<option value=\"'+esc(category.slug)+'\">'+esc(category.label)+'</option>';}).join('');",
    "if(current) select.value=current;",
    "}",
    "function fillProducts(){",
    "var select=document.getElementById('product');",
    "var current=select.value;",
    "var products=board.products.filter(function(product){return product.category===selectedCategory();});",
    "select.innerHTML=products.map(function(product){return '<option value=\"'+esc(product.id)+'\">'+esc(product.id+' | '+product.name)+'</option>';}).join('');",
    "if(current) select.value=current;",
    "}",
    "function draw(){",
    "var slug=selectedCategory();",
    "var cover=board.covers&&board.covers[slug];",
    "var image=document.getElementById('coverImg');",
    "var empty=document.getElementById('coverEmpty');",
    "if(cover){image.hidden=false;image.src=cover;empty.hidden=true;}else{image.hidden=true;image.removeAttribute('src');empty.hidden=false;}",
    "var cards=[];",
    "board.products.forEach(function(product){",
    "if(product.category!==slug) return;",
    "(product.photos||[]).forEach(function(url){",
    "cards.push('<article class=\"card\"><img src=\"'+esc(url)+'\" alt=\"\"><p>'+esc(product.name)+'</p>'",
    "+'<button type=\"button\" class=\"ghost\" data-act=\"cover\" data-url=\"'+esc(url)+'\">Set as cover</button>'",
    "+'<button type=\"button\" class=\"danger\" data-act=\"delete\" data-id=\"'+esc(product.id)+'\" data-url=\"'+esc(url)+'\">Delete</button></article>');",
    "});});",
    "document.getElementById('photos').innerHTML=cards.join('')||'<p>No photos in this category yet.</p>';",
    "}",
    "function refresh(message){",
    "google.script.run.withSuccessHandler(function(data){board=data;fillCategories();fillProducts();draw();say(message||'');})",
    ".withFailureHandler(function(err){say(err&&err.message?err.message:'The photos could not be loaded.');}).getUploadData();",
    "}",
    "function shrink(file){return new Promise(function(resolve,reject){",
    "var reader=new FileReader(); reader.onerror=reject;",
    "reader.onload=function(){var img=new Image(); img.onerror=reject; img.onload=function(){",
    "var max=1000, scale=Math.min(1,max/Math.max(img.width,img.height));",
    "var canvas=document.createElement('canvas');",
    "canvas.width=Math.max(1,Math.round(img.width*scale)); canvas.height=Math.max(1,Math.round(img.height*scale));",
    "canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);",
    "resolve({name:'photo.jpg',mime:'image/jpeg',data:canvas.toDataURL('image/jpeg',0.72).split(',')[1]});",
    "}; img.src=reader.result;}; reader.readAsDataURL(file);});}",
    "function setPicksEnabled(on){",
    "Array.prototype.forEach.call(document.querySelectorAll('.file-btn'),function(label){label.classList.toggle('is-off',!on);});",
    "Array.prototype.forEach.call(document.querySelectorAll('button'),function(button){button.disabled=!on;});",
    "}",
    "function uploadList(fileList){",
    "var files=Array.prototype.slice.call(fileList||[]);",
    "if(!files.length){say('Choose at least one photo.');return;}",
    "if(!selectedProduct()){say('Choose a product.');return;}",
    "setPicksEnabled(false);",
    "var index=0;",
    "function next(){",
    "if(index>=files.length){setPicksEnabled(true);refresh('Saved.');return;}",
    "say('Uploading '+(index+1)+' of '+files.length+'…');",
    "shrink(files[index]).then(function(payload){",
    "google.script.run.withSuccessHandler(function(){index++;next();}).withFailureHandler(function(err){",
    "setPicksEnabled(true);",
    "say(err&&err.message?err.message:'That photo could not be saved. Try one picture.');",
    "}).saveProductPhoto(shopId,shopPass,selectedProduct(),payload);",
    "}).catch(function(){setPicksEnabled(true);say('That photo could not be read.');});",
    "}",
    "next();",
    "}",
    "document.getElementById('category').onchange=function(){fillProducts();draw();};",
    "document.getElementById('gallery').onchange=function(event){uploadList(event.target.files);event.target.value='';};",
    "document.getElementById('camera').onchange=function(event){uploadList(event.target.files);event.target.value='';};",
    "document.getElementById('photos').onclick=function(event){",
    "var button=event.target.closest('button'); if(!button) return;",
    "var url=button.getAttribute('data-url');",
    "if(button.getAttribute('data-act')==='cover'){",
    "button.disabled=true; say('Saving the cover…');",
    "google.script.run.withSuccessHandler(function(){refresh('Cover saved.');}).withFailureHandler(function(err){button.disabled=false;say(err&&err.message?err.message:'The cover could not be saved.');}).setCategoryCover(shopId,shopPass,selectedCategory(),url);",
    "return;}",
    "if(button.getAttribute('data-act')==='delete'){",
    "if(!confirm('Remove this photo?')) return;",
    "button.disabled=true; say('Removing…');",
    "google.script.run.withSuccessHandler(function(){refresh('Photo removed.');}).withFailureHandler(function(err){button.disabled=false;say(err&&err.message?err.message:'The photo could not be removed.');}).deleteProductPhoto(shopId,shopPass,button.getAttribute('data-id'),url);",
    "}",
    "};",
    "function openStudio(){document.getElementById('gate').hidden=true;document.getElementById('studio').hidden=false;refresh('');}",
    "function clearSavedSignIn(){",
    "try{sessionStorage.removeItem(ID_KEY);sessionStorage.removeItem(PASS_KEY);}catch(e){}",
    "try{localStorage.removeItem(ID_KEY);localStorage.removeItem(PASS_KEY);localStorage.removeItem(REMEMBER_KEY);}catch(e){}",
    "}",
    "function saveSignIn(remember){",
    "try{sessionStorage.setItem(ID_KEY,shopId);sessionStorage.setItem(PASS_KEY,shopPass);}catch(e){}",
    "try{",
    "if(remember){localStorage.setItem(ID_KEY,shopId);localStorage.setItem(PASS_KEY,shopPass);localStorage.setItem(REMEMBER_KEY,'1');}",
    "else{localStorage.removeItem(ID_KEY);localStorage.removeItem(PASS_KEY);localStorage.removeItem(REMEMBER_KEY);}",
    "}catch(e){}",
    "}",
    "function loadSavedSignIn(){",
    "var remember=false;",
    "try{remember=localStorage.getItem(REMEMBER_KEY)==='1';}catch(e){}",
    "document.getElementById('rememberMe').checked=remember;",
    "try{",
    "if(remember){shopId=localStorage.getItem(ID_KEY)||'';shopPass=localStorage.getItem(PASS_KEY)||'';}",
    "if(!shopId||!shopPass){shopId=sessionStorage.getItem(ID_KEY)||'';shopPass=sessionStorage.getItem(PASS_KEY)||'';}",
    "}catch(e){}",
    "if(shopId) document.getElementById('shopId').value=shopId;",
    "if(shopPass) document.getElementById('shopPass').value=shopPass;",
    "}",
    "function signIn(){",
    "shopId=document.getElementById('shopId').value.trim();",
    "shopPass=document.getElementById('shopPass').value;",
    "var remember=document.getElementById('rememberMe').checked;",
    "google.script.run.withSuccessHandler(function(){",
    "saveSignIn(remember);",
    "openStudio();",
    "}).withFailureHandler(function(err){say(err&&err.message?err.message:'That id or password is not right.');}).checkAdmin(shopId,shopPass);",
    "}",
    "document.getElementById('signIn').onclick=signIn;",
    "loadSavedSignIn();",
    "if(shopId&&shopPass){google.script.run.withSuccessHandler(openStudio).withFailureHandler(function(){shopPass='';clearSavedSignIn();say('Sign in to add or remove photos.');}).checkAdmin(shopId,shopPass);}else{say('Sign in to add or remove photos.');}",
    "</script></main></body></html>"
  ].join("");
  return HtmlService.createHtmlOutput(html).setTitle("Nayra photos");
}



function appendPhotosToRow(productId, urls) {
  if (!productId || !urls.length) return;
  var sheet = catalogueSheet();
  var values = sheet.getDataRange().getValues();
  if (!values.length) return;
  var headers = values[0].map(function (header) {
    return String(header || "").trim().toLowerCase();
  });
  var idCol = headers.indexOf("id");
  var photoCol = headers.indexOf("photos");
  if (photoCol === -1) photoCol = headers.indexOf("photo");
  if (idCol === -1 || photoCol === -1) return;
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][idCol] || "").trim().toLowerCase() !== productId.toLowerCase()) continue;
    var existing = String(values[r][photoCol] || "").trim();
    var add = urls.filter(function (url) { return existing.indexOf(url) === -1; });
    if (!add.length) return;
    sheet.getRange(r + 1, photoCol + 1).setValue(existing ? add.join("\n") + "\n" + existing : add.join("\n"));
    return;
  }
}

var STAT_KEYS = ["views", "checks", "visitors", "contacted", "whatsapp", "calls", "directions", "asks", "reserves", "instagram"];

function shopToday() {
  return Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd");
}

function normalizeShopDate(value) {
  if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
    return Utilities.formatDate(value, "Asia/Kolkata", "yyyy-MM-dd");
  }
  var text = String(value || "").trim();
  var iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + "-" + iso[2] + "-" + iso[3];
  var parsed = new Date(text);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, "Asia/Kolkata", "yyyy-MM-dd");
  }
  return text;
}

function shiftShopDate(iso, days) {
  var parts = String(normalizeShopDate(iso) || "").split("-");
  var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  date.setUTCDate(date.getUTCDate() + days);
  return Utilities.formatDate(date, "UTC", "yyyy-MM-dd");
}

function ensureHiddenSheet(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    try { sheet.hideSheet(); } catch (err) { /* the catalogue sheet stays visible */ }
  }
  return sheet;
}

function blankStatRow() {
  var row = { date: "" };
  STAT_KEYS.forEach(function (key) { row[key] = 0; });
  return row;
}

function bumpCell(sheet, row, col) {
  var cell = sheet.getRange(row, col);
  cell.setValue((Number(cell.getValue()) || 0) + 1);
}

function statsRowFor(sheet, date) {
  var last = sheet.getLastRow();
  if (last < 1) {
    sheet.appendRow(["date"].concat(STAT_KEYS));
    last = 1;
  }
  if (last >= 2) {
    var dates = sheet.getRange(2, 1, last, 1).getValues();
    for (var i = 0; i < dates.length; i++) {
      if (normalizeShopDate(dates[i][0]) === date) return i + 2;
    }
  }
  var zeros = [];
  STAT_KEYS.forEach(function () { zeros.push(0); });
  sheet.appendRow([date].concat(zeros));
  return sheet.getLastRow();
}

function notePerson(id, contacted, stats, statsRow) {
  var cache = CacheService.getScriptCache();
  var key = "p:" + id;
  var known = "";
  try { known = cache.get(key) || ""; } catch (err) { known = ""; }
  if (known === "c" || (known === "1" && !contacted)) return;
  var people = ensureHiddenSheet("Site people", ["id", "firstSeen", "contacted"]);
  var last = people.getLastRow();
  var found = null;
  if (last >= 2) {
    found = people.getRange(2, 1, last, 1).createTextFinder(id).matchEntireCell(true).findNext();
  }
  if (!found) {
    people.appendRow([id, new Date(), contacted ? 1 : 0]);
    bumpCell(stats, statsRow, 4);
    if (contacted) bumpCell(stats, statsRow, 5);
    try { cache.put(key, contacted ? "c" : "1", 21600); } catch (err) {}
    return;
  }
  var mark = String(people.getRange(found.getRow(), 3).getValue()) === "1";
  if (contacted && !mark) {
    people.getRange(found.getRow(), 3).setValue(1);
    bumpCell(stats, statsRow, 5);
    mark = true;
  }
  try { cache.put(key, mark ? "c" : "1", 21600); } catch (err) {}
}

function bumpPage(date, page) {
  var allowed = { home: 1, categories: 1, about: 1, contact: 1, location: 1, delivery: 1 };
  if (!allowed[page]) return;
  var sheet = ensureHiddenSheet("Site pages", ["date", "page", "count"]);
  var last = sheet.getLastRow();
  if (last >= 2) {
    var dates = sheet.getRange(2, 1, last, 2).getValues();
    for (var i = 0; i < dates.length; i++) {
      if (normalizeShopDate(dates[i][0]) === date && String(dates[i][1]) === page) {
        bumpCell(sheet, i + 2, 3);
        return;
      }
    }
  }
  sheet.appendRow([date, page, 1]);
}

function recordTrack(params) {
  var event = String(params.event || "");
  var columns = { view: 2, check: 3, whatsapp: 6, call: 7, directions: 8, ask: 9, reserve: 10, instagram: 11 };
  if (!columns[event]) return;
  if (String(params.admin || "") === "1") return;
  var id = String(params.vid || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 40);
  var page = String(params.p || "").replace(/[^a-z-]/g, "").slice(0, 24);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(4000)) return;
  try {
    var today = shopToday();
    var stats = ensureHiddenSheet("Site stats", ["date"].concat(STAT_KEYS));
    var row = statsRowFor(stats, today);
    bumpCell(stats, row, columns[event]);
    if (event === "view") {
      if (id) notePerson(id, false, stats, row);
      bumpPage(today, page);
    }
    if (id && (event === "whatsapp" || event === "call" || event === "ask" || event === "reserve")) {
      notePerson(id, true, stats, row);
    }
  } finally {
    lock.releaseLock();
  }
}

function readStatRows() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Site stats");
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow(), 1 + STAT_KEYS.length).getValues().map(function (row) {
    var item = blankStatRow();
    item.date = normalizeShopDate(row[0]);
    STAT_KEYS.forEach(function (key, index) { item[key] = Number(row[index + 1]) || 0; });
    return item;
  }).filter(function (item) { return /^\d{4}-\d{2}-\d{2}$/.test(item.date); });
}

function sumStatRows(rows) {
  var total = blankStatRow();
  rows.forEach(function (row) {
    STAT_KEYS.forEach(function (key) { total[key] += row[key]; });
  });
  return total;
}

function filledDays(rows, today, count) {
  var byDate = {};
  rows.forEach(function (row) { byDate[row.date] = row; });
  var days = [];
  for (var i = count - 1; i >= 0; i--) {
    var date = shiftShopDate(today, -i);
    var blank = blankStatRow();
    blank.date = date;
    days.push(byDate[date] || blank);
  }
  return days;
}

function readPageTotals(since) {
  var labels = { home: "Home", categories: "Categories", about: "About", contact: "Contact", location: "Visit", delivery: "Delivery" };
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Site pages");
  var totals = {};
  since = normalizeShopDate(since);
  if (sheet && sheet.getLastRow() >= 2) {
    sheet.getRange(2, 1, sheet.getLastRow(), 3).getValues().forEach(function (row) {
      var date = normalizeShopDate(row[0]);
      var page = String(row[1] || "");
      if (!labels[page] || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < since) return;
      totals[page] = (totals[page] || 0) + (Number(row[2]) || 0);
    });
  }
  return Object.keys(labels).map(function (page) {
    return { page: page, label: labels[page], count: totals[page] || 0 };
  });
}

function readShopStats() {
  var today = shopToday();
  var rows = readStatRows();
  function since(daysBack) {
    var start = shiftShopDate(today, -daysBack);
    return sumStatRows(rows.filter(function (row) { return row.date >= start && row.date <= today; }));
  }
  return {
    stats: true,
    today: today,
    ranges: {
      today: since(0),
      week: since(6),
      month: since(29),
      all: sumStatRows(rows),
    },
    days: filledDays(rows, today, 14),
    pages: readPageTotals(shiftShopDate(today, -29)),
  };
}

function doPost(e) {
  var body = {};
  try {
    body = JSON.parse((e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json({ ok: false, error: "Bad request." });
  }
  var action = String(body.action || "").toLowerCase();
  try {
    if (action === "check") {
      assertAdmin(body.id, body.password);
      return json({ ok: true });
    }
    if (action === "data") {
      assertAdmin(body.id, body.password);
      var data = getUploadData();
      data.ok = true;
      return json(data);
    }
    if (action === "upload") {
      var saved = saveProductPhoto(body.id, body.password, body.productId, body.file);
      saved.ok = true;
      return json(saved);
    }
    if (action === "delete") {
      var removed = deleteProductPhoto(body.id, body.password, body.productId, body.url);
      removed.ok = true;
      return json(removed);
    }
    if (action === "cover") {
      var cover = setCategoryCover(body.id, body.password, body.category, body.url);
      cover.ok = true;
      return json(cover);
    }
    if (action === "reorder") {
      var ordered = reorderProductPhotos(body.id, body.password, body.productId, body.urls || []);
      ordered.ok = true;
      return json(ordered);
    }
    return json({ ok: false, error: "Unknown action." });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doGet(e) {
  var page = e && e.parameter ? String(e.parameter.page || "") : "";
  if (page === "bridge") return bridgePage();
  if (page === "upload") return uploadPage();
  if (page === "track") {
    try { recordTrack(e.parameter || {}); } catch (err) { /* a missed count should not break the shop */ }
    return json({ ok: true });
  }
  if (page === "stats") {
    if (!adminAllowed(e.parameter && e.parameter.key)) {
      return json({ stats: false, error: "Sign in required." });
    }
    try { return json(readShopStats()); } catch (err) {
      return json({ stats: true, error: "The counts could not be read." });
    }
  }
  var sheet = catalogueSheet();
  var values = sheet.getDataRange().getValues();
  if (!values.length) {
    return json({ items: [], warnings: ["The sheet is empty."] });
  }

  var headers = values.shift().map(function (header) {
    return String(header || "").trim().toLowerCase();
  });
  var items = [];
  var warnings = [];
  values.forEach(function (row, index) {
    var item = {};
    var blank = true;
    headers.forEach(function (header, cellIndex) {
      if (!header) return;
      item[header] = String(row[cellIndex] == null ? "" : row[cellIndex]).trim();
      if (item[header]) blank = false;
    });
    if (blank) return;

    var line = index + 2;
    if (!item.name) {
      warnings.push("Row " + line + " was skipped because the name is empty.");
      return;
    }
    var rawCategory = item.category;
    var slug = categorySlug(rawCategory);
    if (!slug) {
      warnings.push("Row " + line + ' ("' + item.name + '") was skipped because the category is empty.');
      return;
    }
    item.category = slug;
    item.categoryLabel = categoryLabelFor(slug, rawCategory);
    if (ALLOWED_AVAILABILITY.indexOf(item.availability) === -1) {
      warnings.push("Row " + line + ' ("' + item.name + '") had an unknown availability value, so it was set to "ask".');
      item.availability = "ask";
    }
    items.push(item);
  });

  return json({
    items: items,
    warnings: warnings,
    covers: readCovers(),
    categories: listCategories(items),
  });
}

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
