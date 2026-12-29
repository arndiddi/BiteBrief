# BiteBrief

**Food labels, in plain English.**

BiteBrief is a web app that helps you understand packaged food labels. It works in any browser on your phone or computer, and you can add it to your phone's Home Screen like an app. Search for a product, see its nutrition and ingredients explained clearly, and compare two products side by side on the same basis.

BiteBrief explains. It never judges. There are no scores, no grades, and no health claims.

**Live app:** https://bitebrief.lovable.app

## Why I built it

Ingredient lists are full of words most people cannot place, like tripotassium phosphate or mixed tocopherols. Comparing two products is also harder than it looks, because each label uses its own serving size. Popular food apps answer both problems with a score that tells you whether a food is good or bad. I wanted to test a different idea: give people plain facts and let them decide.

I approached BiteBrief from a product management perspective and ran it like a real product: a PRD with a clear problem, target user, and riskiest assumptions; wireframes; a scoped MVP with extras pushed to version 2; user testing; launch; iteration based on what testers found; and a case study.

## What it does

* **Search** US packaged foods by name or brand, with suggestions as you type.
* **Scan a barcode** with your camera, or type the number, to open a product or fill a comparison slot.
* **Save foods** with a note, sort them into your own folders such as Gym, and see what you viewed recently.
* **Read a product.** Nutrition per 100 g (or 100 ml for drinks) with a per serving toggle, the full ingredient list, and allergens.
* **Understand ingredients.** Known additives show as colored pills grouped by category. Tap one to see what it is, why it is used, and other names it goes by.
* **Compare two products.** Side by side on the same basis. The larger value in each row is highlighted, with a note that highlighted means more of this nutrient, not better or worse.
* **Move to your phone.** On a computer, the home page shows a QR code that opens BiteBrief on your phone, where scanning works best.
* **Install it.** A Get the app button in the top bar adds BiteBrief to your Home Screen on iPhone or Android, where it opens full screen like an app.

## Product decisions

| Decision | Why |
| --- | --- |
| No scores or health claims | Keeps the app factual and avoids telling people what to eat |
| Per 100 g by default | Different serving sizes make labels hard to compare |
| Highlight only, no arrows or red and green | Arrows and colors read as better or worse |
| Hand written glossary of 30 ingredients | Every explanation is sourced and reviewed, never generated |
| Missing data says "Not available" | The app never invents or estimates a number |
| English and US products only | Keeps the data and the explanations consistent for version 1 |
| Suggestions use at most 6 searches a minute | The data source allows 10, so pressing Search still works when suggestions pause |
| Saved foods stay on the device | No login and nothing to collect. The trade off is no syncing, and the app says so |
| Camera frames never leave the phone | Barcodes are read in the browser, and only the number is looked up |

## User testing (version 1)

3 people, about 5 minutes each, on their own phones.

* All 3 finished all 4 tasks: explain an ingredient, compare two products, go back to one product, and install the app.
* All 3 read the comparison highlight as "more of this nutrient", not as better or worse. This was the riskiest assumption in the PRD.
* Average ease: 4.7 out of 5.
* Main issue found: searches often failed with a connection error. The cause was an outdated search endpoint that refuses anonymous visitors when busy. Search now uses Open Food Facts' newer search service, with a fallback and a clearer error message.

## Data

All product data comes from [Open Food Facts](https://world.openfoodfacts.org), a free, volunteer built food database. Data © Open Food Facts contributors, available under the [ODbL](https://opendatacommons.org/licenses/odbl/).

Because the data is crowd sourced, some products have missing or unusual values. BiteBrief shows exactly what the source has and labels anything missing.

BiteBrief is informational only. It is not medical or dietary advice.

## Built with

* React, TypeScript, TanStack Start, Tailwind CSS, shadcn/ui
* Built with Lovable, with follow up changes made directly in GitHub
* No backend, database, or login. The browser talks to Open Food Facts directly, and results are cached for the session. Saved foods, notes, folders, and history are kept in the browser's own storage.
* Barcodes are read on the device with zxing-wasm.
* A small service worker caches the app itself so it can be installed. It never caches food data.

## Run it locally

```sh
bun install
bun run dev
```

Run the tests with `bun run test`.

## What is next

* USDA FoodData Central as a second data source, to fill gaps such as missing carbohydrates
* A timed test comparing BiteBrief with reading labels by hand
