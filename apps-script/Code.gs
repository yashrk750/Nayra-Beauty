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
 * Phone photos: deploy this script as a web app (Execute as Me, access Anyone),
 * then run setupPhotoForm. Open the link it shows on your phone, pick the product,
 * and choose the pictures. The file names can stay as they are.
 *
 * Optional: leave the photos cell empty and drop files in the Drive folder below,
 * named like the product id (P001-1.jpg). A pasted https or Drive share link
 * in the photos cell is also used.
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

function photoFolderIndex() {
  var index = {};
  if (!PHOTO_FOLDER_ID) return index;
  var folder = DriveApp.getFolderById(PHOTO_FOLDER_ID);
  var files = folder.getFiles();
  while (files.hasNext()) {
    var file = files.next();
    var name = String(file.getName() || "");
    var base = name.replace(/\.[^.]+$/, "").toLowerCase();
    var match = base.match(/^([a-z]+\d+)(?:-|$)/);
    if (!match) continue;
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (err) { /* the website can only show files that are already shared */ }
    if (!index[match[1]]) index[match[1]] = [];
    index[match[1]].push({
      name: base,
      url: "https://lh3.googleusercontent.com/d/" + file.getId() + "=w1200",
    });
  }
  Object.keys(index).forEach(function (key) {
    index[key].sort(function (a, b) {
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
  });
  return index;
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Nayra photos")
    .addItem("Create phone upload form", "setupPhotoForm")
    .addToUi();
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
  try {
    SpreadsheetApp.getUi().alert("Open this link on your phone and save it:\n\n" + url);
  } catch (err) { /* the execution log still has the link */ }
  return url;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function uploadPage() {
  var options = productChoices().map(function (choice) {
    var id = choice.split("|")[0].trim();
    return '<option value="' + escapeHtml(id) + '">' + escapeHtml(choice) + "</option>";
  }).join("");
  var html = [
    "<!DOCTYPE html><html><head><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
    "<style>",
    "body{margin:0;font-family:sans-serif;background:#F6F3EE;color:#10233F}",
    "main{max-width:32rem;margin:0 auto;padding:24px 16px 48px}",
    "h1{font-size:1.6rem;margin:0 0 8px}",
    "p{line-height:1.5}",
    "label{display:block;font-weight:600;margin-top:18px}",
    "select,button{width:100%;font-size:16px;padding:12px;border-radius:10px}",
    "select{border:1px solid #E4DDD4;background:#fff}",
    "input{display:block;margin-top:8px;font-size:16px}",
    "button{margin-top:20px;border:0;background:#10233F;color:#fff}",
    "button:disabled{opacity:.6}",
    "#msg{min-height:1.5em}",
    "</style></head><body><main>",
    "<h1>Add photos</h1>",
    "<p>Pick the product, then choose the pictures from your phone. The file names can stay as they are.</p>",
    "<label for=\"product\">Product</label>",
    "<select id=\"product\">" + options + "</select>",
    "<label for=\"files\">Photos</label>",
    "<input id=\"files\" type=\"file\" accept=\"image/*\" multiple>",
    "<button id=\"save\" type=\"button\">Save photos</button>",
    "<p id=\"msg\"></p>",
    "<script>",
    "document.getElementById('save').onclick=function(){",
    "var input=document.getElementById('files');",
    "var msg=document.getElementById('msg');",
    "var button=document.getElementById('save');",
    "var files=input.files;",
    "if(!files.length){msg.textContent='Choose at least one photo.';return;}",
    "button.disabled=true;msg.textContent='Uploading…';",
    "var jobs=[];",
    "for(var i=0;i<files.length;i++) jobs.push(shrink(files[i]));",
    "Promise.all(jobs).then(function(payloads){",
    "google.script.run.withSuccessHandler(function(){",
    "msg.textContent='Saved. You can choose more photos for this product or another one.';",
    "input.value='';button.disabled=false;",
    "}).withFailureHandler(function(err){",
    "msg.textContent=err&&err.message?err.message:'The photos could not be saved.';",
    "button.disabled=false;",
    "}).saveProductPhotos(document.getElementById('product').value,payloads);",
    "}).catch(function(){msg.textContent='Those photos could not be read.';button.disabled=false;});",
    "};",
    "function shrink(file){return new Promise(function(resolve,reject){",
    "var reader=new FileReader();",
    "reader.onerror=reject;",
    "reader.onload=function(){",
    "var img=new Image();",
    "img.onerror=reject;",
    "img.onload=function(){",
    "var max=1600,scale=Math.min(1,max/Math.max(img.width,img.height));",
    "var canvas=document.createElement('canvas');",
    "canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);",
    "canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);",
    "var name=(file.name||'photo').replace(/\\.[^.]+$/,'')+'.jpg';",
    "resolve({name:name,mime:'image/jpeg',data:canvas.toDataURL('image/jpeg',0.82).split(',')[1]});",
    "};img.src=reader.result;};reader.readAsDataURL(file);});}",
    "</script></main></body></html>"
  ].join("");
  return HtmlService.createHtmlOutput(html).setTitle("Nayra photos");
}

function saveProductPhotos(productId, files) {
  productId = String(productId || "").trim();
  if (!productId) throw new Error("Choose a product.");
  if (!files || !files.length) throw new Error("Choose at least one photo.");
  var folder = DriveApp.getRootFolder();
  try { if (PHOTO_FOLDER_ID) folder = DriveApp.getFolderById(PHOTO_FOLDER_ID); } catch (err) { /* keep the photos in My Drive */ }
  var urls = [];
  for (var i = 0; i < files.length; i++) {
    var file = files[i];
    var blob = Utilities.newBlob(Utilities.base64Decode(file.data), file.mime || "image/jpeg", file.name || ("photo-" + (i + 1) + ".jpg"));
    var created = folder.createFile(blob);
    try { created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { /* share the file from Drive if this is blocked */ }
    urls.push("https://lh3.googleusercontent.com/d/" + created.getId() + "=w1200");
  }
  appendPhotosToRow(productId, urls);
  return urls.length;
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
    sheet.getRange(r + 1, photoCol + 1).setValue(existing ? existing + "\n" + add.join("\n") : add.join("\n"));
    return;
  }
}

function doGet(e) {
  if (e && e.parameter && e.parameter.page === "upload") return uploadPage();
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
  var folderPhotos = {};
  try {
    folderPhotos = photoFolderIndex();
  } catch (err) {
    warnings.push("The photo folder could not be read. Check PHOTO_FOLDER_ID.");
  }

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
    if (ALLOWED_CATEGORIES.indexOf(item.category) === -1) {
      warnings.push("Row " + line + ' ("' + item.name + '") was skipped. Category must be one of: ' + ALLOWED_CATEGORIES.join(", ") + ".");
      return;
    }
    if (ALLOWED_AVAILABILITY.indexOf(item.availability) === -1) {
      warnings.push("Row " + line + ' ("' + item.name + '") had an unknown availability value, so it was set to "ask".');
      item.availability = "ask";
    }
    var found = folderPhotos[String(item.id || "").trim().toLowerCase()] || [];
    if (found.length) {
      var links = found.map(function (photo) { return photo.url; }).join("\n");
      item.photos = item.photos ? item.photos + "\n" + links : links;
    }
    items.push(item);
  });

  return json({ items: items, warnings: warnings });
}

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
