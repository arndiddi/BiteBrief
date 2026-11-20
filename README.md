# BiteBrief Food Label Guide

Build BiteBrief, a phone first web app that explains packaged food labels in plain English. Users search for a packaged food, see its nutrition and ingredients explained clearly, and compare two products side by side on the same basis. BiteBrief explains; it never judges. No scores, no grades, no health claims.

# 1. Stack and scope

- React, TypeScript, Tailwind, shadcn/ui (your default). Frontend only.
- No database, no login, no backend, no Lovable Cloud. All data comes from the public Open Food Facts API, called directly from the browser.
- Three routes:
  - `/` Search
  - `/product/:barcode` Product page
  - `/compare?a=<barcode>&b=<barcode>` Compare (either slot may be empty)
- Make the app installable (web app manifest plus service worker, for example with vite-plugin-pwa, registerType autoUpdate). Name "BiteBrief", short name "BiteBrief", theme color #1f1f1f, background #ffffff, display standalone, a simple generated icon (a bold "B" on a dark rounded square) at 192 and 512 px. The service worker must cache only the app shell, never Open Food Facts API responses. Do not register the service worker inside an iframe (the Lovable preview).
- Not in scope, do not build: barcode scanning, AI generated text, accounts, favorites, diet filters, scores or ratings, search as you type, a second data source.

# 2. Look and feel

- Design for phones first (390 px wide), and make it work well on desktop with a centered column (max width about 640 px).
- Clean, calm, mostly grayscale. Font: Inter. Text #1f1f1f, muted text #5f5f5f, borders #d4d4d4, light fills #f2f2f2. Links and the comparison accent use blue #1d4ed8. Highlight fill #dbe7fb with text #1e3a8a.
- Touch targets at least 44 px. Real buttons and links, labeled inputs, good contrast.
- Header on every screen: "BiteBrief" wordmark linking to `/`, tagline "Food labels, in plain English" on the search screen.
- Footer on every screen:
  - "Data © Open Food Facts contributors, available under the ODbL." with "Open Food Facts" linking to https://world.openfoodfacts.org and "ODbL" linking to https://opendatacommons.org/licenses/odbl/
  - "Informational only. Not medical or dietary advice."

# 3. Writing rules for all user facing text

- Never use hyphens or dashes in any user facing text. Write "phone first" not "phone-first", "per 100 g" not "per-100g".
- No health language anywhere. Never use words like healthy, unhealthy, good, bad, toxic, dangerous, clean, safe, risky, or linked to. Do not add color coding that implies good or bad (no green or red for nutrition values).
- Ingredient explanations must be shown exactly as written in the glossary in section 8. Do not generate, rewrite, or add to them.
- Never invent, estimate, or fill in nutrition data. If a value is missing from the source, show "Not available from source". A real 0 from the source is shown as 0; a missing value is never shown as 0.

# 4. Open Food Facts API

Rate limits are per user: 10 searches per minute, 100 product reads per minute.

Search (only when the user presses Search or Enter; never while typing):
`https://world.openfoodfacts.org/cgi/search.pl?search_terms=<query>&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,brands,quantity,image_front_small_url`

Product:
`https://world.openfoodfacts.org/api/v2/product/<barcode>.json?fields=code,product_name,brands,quantity,image_front_url,serving_size,serving_quantity,nutriments,ingredients_text_en,ingredients_text,allergens_tags`

- A product response with `status` 0 means not found.
- Cache search results by query and products by barcode in sessionStorage for the session (wrap storage access in try/catch). Repeat searches and repeat product views must not call the API again.
- On HTTP 429, show the "Too many searches" state (section 7). Never retry automatically.
- On a network failure, show the connection error state.
- Prefer `ingredients_text_en`, then fall back to `ingredients_text`.

Nutrients to show, in this order, using these `nutriments` keys:

| Label | per 100 g key | per serving key | Unit shown |
|---|---|---|---|
| Calories | energy-kcal_100g | energy-kcal_serving | kcal |
| Total fat | fat_100g | fat_serving | g |
| Saturated fat | saturated-fat_100g | saturated-fat_serving | g |
| Carbohydrates | carbohydrates_100g | carbohydrates_serving | g |
| Sugars | sugars_100g | sugars_serving | g |
| Fiber | fiber_100g | fiber_serving | g |
| Protein | proteins_100g | proteins_serving | g |
| Sodium | sodium_100g | sodium_serving | mg (the API gives grams; multiply by 1000) |

- Round to at most 1 decimal place (whole numbers for kcal and mg).
- Basis label: say "per 100 ml" instead of "per 100 g" when the product quantity is in ml, l, or fl oz; otherwise "per 100 g".
- Per serving: use the `_serving` value when present. If it is missing but `serving_quantity` (grams) and the per 100 g value exist, calculate it and add a small "calculated" note beside that value. Otherwise show "Not available from source".
- Show the serving size text (`serving_size`) under the product name, or "Serving size not available from source".

# 5. Screens

## Search (`/`)
- Labeled search input "Search packaged foods" with placeholder "Try Cheerios or Greek yogurt", and a Search button.
- Helper text under the input: "Press Search or Enter to look up products."
- Before any search, show three example chips that run a search when tapped: "Cheerios", "Greek yogurt", "Protein powder".
- Results: a count line ("20 results for "oat cereal"") then a list of cards, each with image (or an "No image" placeholder), product name, and brand plus quantity. Missing name: "Name not available from source". Tapping a card opens the product page.
- Loading: skeleton cards.

## Product page (`/product/:barcode`)
- Back link to the results (keep the last query), image, product name, brand and quantity, serving size.
- A full width "Compare with another product" button that opens `/compare?a=<this barcode>`.
- Nutrition section: heading "Nutrition", a two option toggle "Per 100 g" (default) and "Per serving", then the nutrient table. Missing values read "Not available from source" in muted italic text. Under the table: "Per 100 g lets you compare products that have different serving sizes."
- Ingredients section: heading "Ingredients", helper text "Underlined ingredients have a plain English explanation. Tap one to read it.", then the full ingredient text with every glossary match shown as an underlined, tappable button inside the text. If no ingredient text: "Ingredients not available from source". If text exists but nothing matches: "None of these ingredients are in our glossary yet."
- Tapping a match opens a glossary card (a bottom sheet on phones, a dialog on desktop) showing: ingredient name, a category chip, "What it is:" text, "Why it is used:" text, and "Also listed as:" with the aliases. A close button with aria label.
- Allergens section: heading "Allergens", list from `allergens_tags` with the "en:" prefix removed and capitalized, or "Not available from source".
- Link: "View this product on Open Food Facts" to `https://world.openfoodfacts.org/product/<barcode>`.

## Compare (`/compare?a=&b=`)
- Two product cards side by side (Product A, Product B), each with image, name, brand, and a "Change" link that opens a search for that slot only; picking a result fills that slot and keeps the other. An empty slot shows "Add a product" which opens the same slot search.
- Basis toggle "Per 100 g" (default) and "Per serving".
- Always visible legend: a small light blue swatch and the text "Highlighted means more of this nutrient, not better or worse."
- Table: Nutrient | A | B, with the same nutrients as the product page, plus a final "Serving size" row.
- Highlight rule: for each nutrient row, the cell with the larger number gets background #dbe7fb, text #1e3a8a, and semibold weight. No arrows, no icons, no green or red. Equal values: no highlight. If either value is missing: show "Not available" for the missing one and highlight neither.
- Under the table: "Equal values are not highlighted. A row with a missing value is not compared."
- Per serving comparisons use the same per serving logic as the product page.

# 6. Glossary matching

- Build the match list from each glossary entry's name plus every alias.
- Case insensitive, whole word or whole phrase only (do not match "whey" inside "wheyprotein" or "glucose" inside "glucosamine").
- Match the longest term first and never overlap matches, so "glucose syrup" opens Glucose syrup, not Dextrose, and "high fructose corn syrup" opens High fructose corn syrup, not Corn syrup.
- E numbers match with or without a space or parentheses variant (E330, e330, E 330; E340(iii), E340iii).
- Keep the original ingredient text exactly as the source wrote it; only wrap the matched words.

# 7. Empty and error states

- No results: heading "No products found for "<query>"", text "The food database is built by volunteers, so some products are missing. Try:", then bullets "Searching by brand name", "Using fewer words", "Checking the spelling".
- Too many searches (429): heading "Searching is paused for a moment", text "The food database allows 10 searches a minute. Please wait about a minute, then search again. Product pages you already opened still work.", and a "Try again" button.
- Product not found or no nutrition data at all: heading "Nutrition facts are not available", text "The source has no nutrition data for this product yet. BiteBrief never fills in missing numbers.", link "View or add it on Open Food Facts".
- Connection error: heading "Could not reach the food database", text "Check your connection and try again."

# 8. Glossary data

Put this in `src/data/glossary.ts` exactly as written. Do not change any wording.

```ts
export type GlossaryEntry = {
  name: string;
  category: string;
  whatItIs: string;
  whyUsed: string;
  aliases: string[];
};

export const GLOSSARY: GlossaryEntry[] = [
  { name: "Citric acid", category: "Acid", whatItIs: "An acid found naturally in citrus fruits, usually made commercially by fermentation.", whyUsed: "Adds tartness, controls acidity, and helps keep flavor and color steady.", aliases: ["E330"] },
  { name: "Phosphoric acid", category: "Acid", whatItIs: "A mineral acid that contains phosphorus.", whyUsed: "Gives colas their sharp, tangy taste and controls acidity.", aliases: ["orthophosphoric acid", "E338"] },
  { name: "Tripotassium phosphate", category: "Acidity regulator", whatItIs: "A potassium salt of phosphoric acid.", whyUsed: "Adjusts acidity and helps keep texture smooth and stable during processing.", aliases: ["tribasic potassium phosphate", "tripotassium orthophosphate", "E340(iii)"] },
  { name: "Sodium citrate", category: "Acidity regulator", whatItIs: "A sodium salt of citric acid.", whyUsed: "Controls and buffers acidity, balancing sourness and flavor.", aliases: ["trisodium citrate", "E331(iii)"] },
  { name: "Caramel color", category: "Color", whatItIs: "A brown coloring made by heating sugars under controlled conditions.", whyUsed: "Gives drinks and foods a consistent brown color.", aliases: ["E150a", "E150c", "E150d"] },
  { name: "Annatto", category: "Color", whatItIs: "A natural coloring made from the seeds of the achiote tree.", whyUsed: "Adds a yellow to orange color to foods like cheese, butter, and cereal.", aliases: ["annatto extract", "E160b"] },
  { name: "Red 40", category: "Color", whatItIs: "A synthetic red dye approved for food by the FDA as FD&C Red No. 40.", whyUsed: "Adds a bright, consistent red color.", aliases: ["FD&C Red No. 40", "Red 40 Lake", "Allura Red AC", "E129"] },
  { name: "Yellow 5", category: "Color", whatItIs: "A synthetic yellow dye approved for food by the FDA as FD&C Yellow No. 5.", whyUsed: "Adds a bright, consistent yellow color.", aliases: ["FD&C Yellow No. 5", "Yellow 5 Lake", "tartrazine", "E102"] },
  { name: "Yellow 6", category: "Color", whatItIs: "A synthetic orange yellow dye approved for food by the FDA as FD&C Yellow No. 6.", whyUsed: "Adds a consistent orange or yellow color.", aliases: ["FD&C Yellow No. 6", "Yellow 6 Lake", "Sunset Yellow FCF", "E110"] },
  { name: "Soy lecithin", category: "Emulsifier", whatItIs: "A fatty substance taken from soybean oil. Sunflower lecithin is the same type of ingredient from sunflowers.", whyUsed: "Helps oil and water mix and stay mixed, and keeps powders from clumping.", aliases: ["lecithin", "sunflower lecithin", "E322"] },
  { name: "Chicory root fiber", category: "Fiber", whatItIs: "A plant fiber taken from the root of the chicory plant, usually rich in a fiber called inulin.", whyUsed: "Adds fiber, holds water, adds mild sweetness, and helps bars hold their texture.", aliases: ["inulin"] },
  { name: "Natural flavors", category: "Flavor", whatItIs: "Flavorings made from plant or animal sources such as fruits, spices, vegetables, or dairy.", whyUsed: "Adds or strengthens a specific taste. Labels may group many flavorings under this one name.", aliases: ["natural flavor", "natural flavoring"] },
  { name: "Artificial flavors", category: "Flavor", whatItIs: "Flavorings made from sources other than plants or animals, often designed to match a familiar taste.", whyUsed: "Adds a specific taste that stays consistent from batch to batch.", aliases: ["artificial flavor", "artificial flavoring"] },
  { name: "Monosodium glutamate", category: "Flavor enhancer", whatItIs: "The sodium salt of glutamate, an amino acid found naturally in foods like tomatoes and cheese. Made commercially by fermentation.", whyUsed: "Brings out savory, meaty flavor (umami).", aliases: ["MSG", "E621"] },
  { name: "Disodium inosinate and disodium guanylate", category: "Flavor enhancer", whatItIs: "Two salts of compounds also found in foods like mushrooms and meat, usually made by fermentation.", whyUsed: "Boost savory flavor, mostly when used together with MSG.", aliases: ["disodium inosinate", "disodium guanylate", "E631", "E627", "disodium 5' ribonucleotides", "E635", "I+G"] },
  { name: "Baking soda", category: "Leavening agent", whatItIs: "Sodium bicarbonate, a mineral salt that releases gas bubbles when heated or mixed with an acid.", whyUsed: "Makes doughs and bars rise and gives a lighter, crisper texture.", aliases: ["sodium bicarbonate", "bicarbonate of soda", "E500"] },
  { name: "Mixed tocopherols", category: "Preservative", whatItIs: "A blend of vitamin E compounds, often taken from vegetable oils.", whyUsed: "Slows fats from going stale, so food tastes fresh longer.", aliases: ["vitamin E", "tocopherols", "E306"] },
  { name: "Sodium benzoate", category: "Preservative", whatItIs: "The sodium salt of benzoic acid, an acid that also occurs naturally in some fruits and spices.", whyUsed: "Slows the growth of mold and yeast in acidic foods and drinks.", aliases: ["E211", "potassium benzoate", "E212"] },
  { name: "Whey protein", category: "Protein", whatItIs: "The protein in whey, the liquid left over when milk is made into cheese.", whyUsed: "Adds protein and a creamy texture. It is the main ingredient in many protein powders.", aliases: ["whey", "whey protein concentrate", "whey protein isolate", "hydrolyzed whey protein"] },
  { name: "Live and active cultures", category: "Culture", whatItIs: "Live bacteria used to ferment milk into yogurt.", whyUsed: "Turn the natural sugar in milk into lactic acid, which makes yogurt tangy and thick.", aliases: ["live cultures", "active cultures", "S. thermophilus", "L. bulgaricus", "L. acidophilus", "bifidus", "L. casei", "L. rhamnosus"] },
  { name: "High fructose corn syrup", category: "Sweetener", whatItIs: "A corn syrup in which some of the glucose has been changed into fructose, which makes it sweeter.", whyUsed: "Sweetens drinks and foods, mixes easily into liquids, and keeps baked goods soft.", aliases: ["HFCS", "glucose fructose syrup", "isoglucose"] },
  { name: "Corn syrup", category: "Sweetener", whatItIs: "A thick, sweet syrup made by breaking down corn starch into glucose.", whyUsed: "Adds sweetness, keeps foods moist, and helps stop sugar from crystallizing.", aliases: ["glucose corn syrup"] },
  { name: "Glucose syrup", category: "Sweetener", whatItIs: "A thick syrup made by partly breaking down starch into glucose, maltose, and other short carbohydrates. When it is made from corn, it is called corn syrup.", whyUsed: "Adds sweetness and body, and its stickiness can help bind ingredients and make bars chewy.", aliases: [] },
  { name: "Dextrose", category: "Sweetener", whatItIs: "A simple sugar, the same as glucose, usually made from corn starch.", whyUsed: "Adds mild sweetness and helps foods brown.", aliases: ["corn sugar", "glucose"] },
  { name: "Aspartame", category: "Sweetener", whatItIs: "A low calorie sweetener made from two amino acids, about 200 times sweeter than sugar.", whyUsed: "Adds sweetness with very few calories, often in diet and zero sugar drinks.", aliases: ["E951"] },
  { name: "Acesulfame potassium", category: "Sweetener", whatItIs: "A calorie free sweetener about 200 times sweeter than sugar.", whyUsed: "Adds sweetness without calories, often paired with another sweetener.", aliases: ["Ace K", "acesulfame K", "E950"] },
  { name: "Sucralose", category: "Sweetener", whatItIs: "A calorie free sweetener made from sugar, about 600 times sweeter than sugar.", whyUsed: "Adds sweetness without calories.", aliases: ["E955"] },
  { name: "Maltodextrin", category: "Thickener", whatItIs: "A carbohydrate powder made by partly breaking down starch from corn, rice, or potatoes into shorter chains.", whyUsed: "Adds bulk, carries and spreads flavors evenly, and improves texture.", aliases: ["corn maltodextrin"] },
  { name: "Modified food starch", category: "Thickener", whatItIs: "Starch that has been treated with heat, enzymes, or approved processes so it holds up better in cooking and storage.", whyUsed: "Thickens and keeps texture steady when food is heated, frozen, or stored.", aliases: ["modified corn starch", "modified tapioca starch"] },
  { name: "Corn starch", category: "Thickener", whatItIs: "Starch taken from the corn kernel and dried into a fine powder.", whyUsed: "Thickens, binds, and adds structure and texture.", aliases: ["cornstarch", "maize starch"] },
];
```

# 9. Test barcodes

Use these to check the build works end to end (they are real Open Food Facts entries):

| Product | Barcode |
|---|---|
| Cheerios | 0016000435094 |
| Frosted Flakes | 0041192100437 |
| Lay's Classic | 0028400090858 |
| Doritos Nacho Cheese | 0028400070560 |
| Pepsi | 01201303 |
| Sprite | 0049000028928 |
| Chobani Plain Nonfat Greek Yogurt | 0894700010137 |
| Nature Valley Crunchy Oats 'n Honey | 0016000264601 |
| KIND Caramel Almond and Sea Salt | 0602652270291 |
| Optimum Nutrition Gold Standard Whey | 0748927028614 |

Expected checks: `/product/0016000435094` underlines corn starch, tripotassium phosphate, and mixed tocopherols. `/product/0028400090858` shows "None of these ingredients are in our glossary yet." `/compare?a=01201303&b=0049000028928` shows "Not available" for Pepsi's saturated fat and fiber, with no highlight on those rows.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ff91ed9f-211a-4212-9d52-e541894f0e07).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
