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
 * Put one image link per line in "photos", or use the photo1/photo2 columns.
 */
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

function doGet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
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
    if (ALLOWED_CATEGORIES.indexOf(item.category) === -1) {
      warnings.push("Row " + line + ' ("' + item.name + '") was skipped. Category must be one of: ' + ALLOWED_CATEGORIES.join(", ") + ".");
      return;
    }
    if (ALLOWED_AVAILABILITY.indexOf(item.availability) === -1) {
      warnings.push("Row " + line + ' ("' + item.name + '") had an unknown availability value, so it was set to "ask".');
      item.availability = "ask";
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
