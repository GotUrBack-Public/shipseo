# Proof: twelve real small business sites

Run on 20 December 2026 with ShipSEO 1.1.0 against twelve live UK small business websites: cafés, coffee roasters, a roofer, salons, a skin clinic, a tree surgeon, a builder and a dog groomer. Two sites each on Wix, Squarespace, WordPress, Shopify, Webflow and GoDaddy Website Builder.

The businesses are not named. This is a test of ShipSEO, not a public audit of anyone's website, so every site is shown only by its kind of business and the builder it uses.

## How it was run

```sh
shipseo check <url> --max 15 --concurrency 2 --delay 500 --no-deep --no-history
```

Fifteen pages each, two requests at a time with a pause between them, read only. `--platform` was left out on purpose, to test automatic detection. Each builder was confirmed by hand from the page's own asset hosts and headers before the run. One shop started rate-limiting after three runs, so it was not run again.

## Results (first run, 1.1.0)

| Site | Builder | Pages | Builder detected | Critical | High | Medium | Low |
|---|---|---|---|---|---|---|---|
| Community café | Wix | 9 | Yes | 0 | 0 | 3 | 18 |
| Café | Wix | 5 | Yes | 0 | 0 | 6 | 15 |
| Coffee roaster | Squarespace | 15 | Yes | 0 | 1 | 16 | 67 |
| Skin clinic | Squarespace | 15 | Yes | 0 | 1 | 1 | 30 |
| Roofer | WordPress | 15 | Yes | 0 | 16 | 17 | 16 |
| Hair and beauty salon | WordPress | 15 | Yes | 0 | 0 | 19 | 35 |
| Roaster and café | Shopify | 15 | Yes | 0 | 7 | 6 | 23 |
| Coffee roaster | Shopify | 15 | Yes | 0 | 0 | 3 | 10 |
| Tree surgeon | Webflow | 15 | Yes | 0 | 0 | 0 | 18 |
| Builder | Webflow | 15 | Yes | 0 | 1 | 0 | 51 |
| Hair salon | GoDaddy | 1 | Yes | 1 | 0 | 1 | 7 |
| Dog groomer | GoDaddy | 4 | Yes | 0 | 2 | 4 | 10 |

Builder detection, which picks the plain-English steps in `fixes.md`, was right on all twelve.

## What it found that matters

- **A salon whose robots.txt blocks all of Google.** Critical, and confirmed by hand. The site cannot appear in search at all until one line is removed.
- **A roofer linking to six project pages that no longer exist**, hard-coded as `http://` links on an `https://` site that does not redirect between the two.
- **A Shopify shop whose product pages carry broken structured data** (a JSON-LD block that does not parse), so those products are not eligible for price and stock in search.
- **Most sites have no structured data at all** on inner pages, and five home pages say nothing about the business in a form search and answer engines can read.

## What ShipSEO got wrong, and what changed

| Problem | Effect | Fix |
|---|---|---|
| One link failed with the number 0 as its error code, and the crawler expected text | The whole run crashed with no report, on the first Shopify site | Any error code is turned into text; one bad link is reported as dead, never a crash |
| `report.md` took the builder from the generator tag's first word | Both GoDaddy sites showed "Platform: Starfield" while `fixes.md` said GoDaddy | The report uses the same builder detection as `fixes.md` |
| Squarespace prints one site-wide LocalBusiness block on every page | One missing phone number was reported 15 times | Reported once on the home page, with the number of pages that carry it |
| Shopify's ProductGroup keeps price and stock on each variant, as Google documents | Three product pages told they were not eligible for product results when they were | Offers, images and ratings are read from `hasVariant` |
| Business types were matched by name pattern | `Plumber`, `Bakery`, `CafeOrCoffeeShop` and 120 other LocalBusiness types did not count as the home page's organisation, and `ProfessionalService` was checked as if it were a service offer | The full list of LocalBusiness and Organization types, generated from schema.org; `https://schema.org/Plumber` style types accepted too |

The last row was found by reading the code, not on these twelve sites: none of them used a specific business type. It is covered by tests.

After the first two fixes, the fixed build was run again on eleven of the sites (not the rate-limited shop). Every finding was identical apart from the report's Platform line. The later fixes are covered by `tests/smallbiz.test.ts`.

## Counting each problem once

The roofer's first report had 16 high findings for six dead pages. Each dead page was counted at both its `http://` and `https://` address, and each page that linked to them got its own broken-links finding. Every finding was true, but the count looked far worse than the problem.

Now `http.not-200` is one finding per dead page, with its other addresses and the pages that link to it listed inside, and pages that share exactly the same broken links (a menu or footer on every page) are one broken-links finding that says to fix the shared part once. Covered by `tests/smallbiz.test.ts`.

## Making it stand out for small businesses

After the fixes above, ShipSEO gained checks and a to-do list built for these owners (see the changelog), and the new build was run on eleven of the sites twice more, checking every new finding by hand against the saved pages.

| Run | New findings checked | False positives |
|---|---|---|
| First run of the new checks | about 40 | 8 |
| After fixing those | about 40 | 3, fixed the same evening |

What the false positives taught us, all now covered by tests:

- Builders put the postcode and the next line in neighbouring elements, so text must be joined with spaces ("NorfolkNR8 6AF" hid a postcode).
- A phone number in a tap-to-call link counts, and the number labelled Tel or Call is the business line, not the owner's mobile.
- "Avoid exercise for 24 hours" is aftercare advice, not opening hours; "Open today 08:00 to 17:00" is opening hours.
- Wix, Squarespace and GoDaddy draw their maps with scripts; the Maps API they load, and a Get directions button, count as a map.
- The contact page has to be crawled even when a shop's sitemap fills the page budget with products.
- The business name is the part of the title every page shares, not the last part of the home page title.
- Roofers and builders go to the customer, so they are not told to add opening hours or a map.
- Squarespace hides "Double-click to edit" from visitors; only text a visitor can see counts as placeholder text.

What the new checks found that was real: a salon hidden from Google by robots.txt (now the first line of its report), two businesses on free builder addresses, three sites whose phone number cannot be tapped, numbered or copied page addresses on three sites, a builder's default site name in four page titles, a placeholder phone link, and a coffee roaster whose business details give a different postcode from its contact page.

## By design

ShipSEO always fetches the home page even when robots.txt disallows everything, so it can report the block.
