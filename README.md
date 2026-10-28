# Nayra Beauty

A static site for the Kamothe shop. There is no cart, no checkout, and no build step. Customers browse and enquire on WhatsApp.

Open `index.html` in a browser, or upload the folder to Netlify or any static host. Shop details for every page live in `assets/js/config.js`. The product list lives in the Google Sheet, not in these files.

## What you edit, and where

| Change | Where |
| --- | --- |
| Add, rename, or remove a product | Catalogue sheet |
| Price is not shown | Leave it out. The site has no price column |
| Availability, offer, or new | Sheet columns `availability` and `tags` |
| Photos | Phone photo page, which writes links into the sheet |
| Category cover on the home page | Phone photo page → Set as cover |
| Phone, address, hours, Instagram, exchange rules | `assets/js/config.js` |
| Visit counts | `admin.html` (not linked in the shop menu) |
| Logo | `assets/img/logo.jpg`, then upload the site again |

After a sheet edit, open any page with `?fresh=1`. The browser otherwise reuses the catalogue for five minutes. `?demo=1` shows sample products only. If the sheet cannot be loaded, visitors see a short note and a WhatsApp button, not the samples.

## Catalogue sheet

The site reads the sheet named in `catalogueSheetCsvUrl`. A local CSV file does not update the shop until those rows are in that sheet.

First row:

`id, name, category, availability, tags, photos, note`

Give each product an id that matches its category, counting up inside that category. Keep the id when you only change the name or photos. Photo links are stored against that id.

| Prefix | Category value | Label on the site |
| --- | --- | --- |
| P001 | `purses-bags` | Purses & Bags |
| B001 | `bangles` | Bangles |
| J001 | `imitation-jewellery` | Imitation Jewellery |
| C001 | `cosmetics` | Cosmetics |
| H001 | `hair-accessories` | Hair Accessories |
| G001 | `gift-items` | Gift Items |
| S001 | `seasonal` | Seasonal Products |

A new word in the category column becomes its own category on the shop and on the phone page. The web app address does not change.

`availability` is usually `available` or `limited`. The site also understands `ask` and `soldout`.

`tags` is usually `offer` or `new`. `seasonal` is also recognised and appears in the seasonal section on the home page. One tag per product is enough.

`note` is a short line about the category, the same line for every product in that category. It is not a colour list or a festival name for one product.

`photos` holds https links, one per line, or several links separated by a comma. A picture pasted into the cell does not show. Extra columns `photo` and `photo1` through `photo5` are also read.

## Photos from a phone

Open **`photos.html` on the shop website** (for example `https://your-site/photos.html` or `http://127.0.0.1:8765/photos.html`). Do not use the Apps Script `?page=upload` link for the camera — Google’s page blocks the camera inside its iframe. Gallery can still work there, but **Take a photo** needs `photos.html`.

Sign in with the shop id and password. Tick **Remember me on this phone** if you want that phone to keep the sign-in. Pick the category and the product, then **Choose from gallery** or **Take a photo**. Take a photo opens the phone’s own camera app (not a small camera box on the page). Photos already in the category are listed underneath, with **Delete** and **Set as cover**. The cover is the picture on that category's card on the home page.

`photos.html` signs in and uploads through the web app URL in `catalogueJsonUrl` (`doPost`). After you change `Code.gs`, paste it into Apps Script and deploy a new web app version, or sign-in on `photos.html` will fail.

The first time this is set up:

1. Open the catalogue Sheet → Extensions → Apps Script.
2. Paste `apps-script/Code.gs` and save.
3. Deploy → New deployment → Web app. Execute as **Me**. Who has access: **Anyone**.
4. Paste the web app URL into `catalogueJsonUrl`.
5. In Project settings → Script properties, add `ADMIN_SETUP_ID` and `ADMIN_SETUP_PASS`, then run `setAdminGate`. Those two properties are deleted after the sign-in is saved. Choose a new password. Do not put it in this folder.
6. Deploy a new version after that. Photo uploads and visit counts stay locked until this is done.

Reload the Google Sheet to see the **Nayra photos** menu. Do not use Run on `onOpen` in the script editor. That editor has no sheet window, so it cannot draw the menu.

`PHOTO_FOLDER_ID` at the top of `Code.gs` is the Drive folder for new photos. After you change `Code.gs`, paste it into Apps Script again and deploy a new version. The web app URL stays the same.

## Shop details

Edit `assets/js/config.js` for the name, address, hours, phone, WhatsApp number, Instagram, exchange window, and payment line. Every page reads that file.

Still optional, in the same file:

- `mapsUrl` — the normal Google Maps directions link
- `mapsEmbedUrl` — the iframe src from Google Maps → Share → Embed a map
- `publicSiteUrl` — the live site address, with no trailing slash
- `shareImageUrl` — a full https photo for link previews

Until `assets/img/logo.jpg` exists, the header shows an N.

## Admin

Open `admin.html` and bookmark it. It is not in the header or the phone menu. Sign in with the same shop id and password. The page shows visits and taps on WhatsApp, the phone button, and reserve. Counts are stored in hidden sheets on the catalogue spreadsheet.

## Pages

Customers use Home, Categories, Visit, and Contact. On a phone those four, plus Search, sit in the bar at the bottom. About and Delivery stay in the footer. There is one category page for every product. Search is the box on that page.

## Design

Navy `#10233F`, ivory `#F6F3EE`, gold `#6A4C1C`, and gold on navy `#E7C98A`. Fraunces for headings, Outfit for the interface.
