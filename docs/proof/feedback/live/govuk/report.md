# ShipSEO report: https://www.gov.uk

Crawled 150 pages (121 indexable) in 20.2s on 2026-12-20 13:56 UTC. **Partial crawl:** crawl stopped at --max 150 with 129 queued URLs left; sampled 150 of 407061 sitemap URLs.

**400 findings.** 248 can be fixed safely today, 152 need a decision.

## Site

- Platform: not detected
- Sections crawled: /government/ 83, /employment-tribunal-decisions/ 24, /hmrc-internal-manuals/ 16, /research-for-development-outputs/ 8, /guidance/ 4, /residential-property-tribunal-decisions/ 4
- Sitemap: 407061 URLs, with lastmod; 121 of 121 crawled indexable pages are listed
- robots.txt: 6 groups, 1 Sitemap line
- AI crawlers: search agents allowed in robots.txt, training crawlers allowed, allowed at the edge; llms.txt missing
- Origin variants (http, www): 1 of 3 need a redirect fix
- Skipped because robots.txt disallows them: 1 URL (use --ignore-robots on your own site to include them)
- Internal link targets checked: 639 of 639
- Hosts contacted: gov.uk; nothing off-site

Deeper checks are available, most of them free: real-user Core Web Vitals and their trend (Chrome UX Report), your own clicks and queries joined to this crawl (Search Console, or just pass an export with `--gsc`), rankings and AI search citations. Run `shipseo connect`.

## By cause

Read top to bottom. The first group is usually short, and nothing else matters for a page until it is fixed. Add a Search Console export with `--gsc` to rank each group by the traffic the affected pages earn.

### 1. Stops pages being found or indexed (2 checks)

Search engines or AI assistants cannot reach, read or index these pages. Nothing else matters for a page until this is fixed.

| Check | Severity | Scope |
|---|---|---|
| `http.not-200` | critical | 1 page |
| `html.thin-server-html` | low | 12 pages |

### 2. Mixed or wrong signals (5 checks)

Search engines can reach the pages but get told different things: which URL is the real one, which language is which, where pages moved. They pick for you, often wrongly.

| Check | Severity | Scope |
|---|---|---|
| `robots.noindex-in-sitemap` | critical | template: /employment-tribunal-decisions/ (24 of 24 pages) |
| `canonical.missing` | medium | template: /hmrc-internal-manuals/ (16 of 16 pages) |
| `meta.description.duplicate` | medium | 4 pages |
| `links.redirected-internal` | low | 12 pages |
| `http.origin-redirect` | low | 1 page |

### 3. How you show up in results (6 checks)

The pages are indexed. These decide what people see: the title, the snippet, the rich result, the card when the page is shared.

| Check | Severity | Scope |
|---|---|---|
| `meta.description.missing` | medium | 40 pages |
| `schema.article-incomplete` | low | 74 pages |
| `og.missing` | low | 40 pages |
| `images.alt-missing` | low | 19 pages |
| `ai.llms-txt-missing` | low | 1 page |
| `schema.home-missing-org` | low | 1 page |

### 4. Housekeeping (4 checks)

Worth tidying when you are in there anyway. Rarely moves anything on its own.

| Check | Severity | Scope |
|---|---|---|
| `title.length` | low | 70 pages |
| `images.dimensions-missing` | low | 45 pages |
| `meta.description.length` | low | 20 pages |
| `h1.multiple` | low | template: /hmrc-internal-manuals/ (16 of 16 pages) |

## Ship today

Safe fixes: adding what is missing or repointing what is broken. None of these can make rankings worse.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `canonical.missing` | medium | template: /hmrc-internal-manuals/ (16 of 16 pages) | Add <link rel="canonical" href="https://www.gov.uk/hmrc-internal-manuals/banking-manual/bkm303200"> (absolute, self-referencing). |
| `links.redirected-internal` | low | 12 pages | Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links. |
| `meta.description.missing` | medium | 40 pages | Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords. |
| `schema.article-incomplete` | low | 74 pages | Fill the missing properties from what the page already shows: headline from the h1, author as a Person with name and url, datePublished and dateModified in ISO 8601 from the CMS. If the page shows no date or author, ask the owner rather than invent one. |
| `og.missing` | low | 40 pages | Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL). |
| `images.alt-missing` | low | 19 pages | Add alt text describing the image content. Use alt="" only for purely decorative images. |
| `ai.llms-txt-missing` | low | 1 page | Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap. |
| `schema.home-missing-org` | low | 1 page | Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links. |
| `images.dimensions-missing` | low | 45 pages | Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS). |

## Needs a decision

Changes an existing value or a policy. The recipe is the recommendation; the owner decides.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `http.not-200` | critical | 1 page | Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap. |
| `robots.noindex-in-sitemap` | critical | template: /employment-tribunal-decisions/ (24 of 24 pages) | If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both. |
| `meta.description.duplicate` | medium | 4 pages | Write a description specific to this page's content. |

## Low priority

Worth knowing, rarely worth a PR on its own. News headlines over 70 characters live here.

| Check | Severity | Scope | Fix |
|---|---|---|---|
| `html.thin-server-html` | low | 12 pages | Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex. |
| `http.origin-redirect` | low | 1 page | Redirect http://gov.uk/ straight to https://www.gov.uk/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly. |
| `title.length` | low | 70 pages | Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news. |
| `meta.description.length` | low | 20 pages | Trim to 155 characters, front-loading the value. |
| `h1.multiple` | low | template: /hmrc-internal-manuals/ (16 of 16 pages) | Keep one <h1> for the page topic, demote the rest to <h2>. |

## Passed

37 of 58 checks found nothing:

- No redirect chains
- Internal links use one scheme and host
- Every indexable page has a title
- Titles are unique
- No generic titles
- Every page has an h1
- Canonicals are absolute
- No canonical loops or conflicts
- Robots meta tags and headers agree; no Noindex in robots.txt
- No robots-blocked pages in the sitemap
- robots.txt declares the sitemap
- Declared sitemaps exist
- Sitemap present
- Sitemap is valid XML
- Sitemap carries lastmod
- Sitemap lastmod dates are W3C Datetime
- No curly quotes in the sitemap
- Every indexable page is in the sitemap
- No broken internal links
- All JSON-LD parses
- All JSON-LD has @context
- Pages with a price and a buy or book action have Product, Offer or Service markup
- Every indexable page has structured data
- og:image URLs resolve
- html lang set
- Viewport meta present
- hreflang codes are valid
- hreflang sets include the page itself
- hreflang links are reciprocal
- hreflang alternates resolve
- AI search agents allowed in robots.txt
- AI crawlers not blocked at the edge
- AI training crawlers allowed in robots.txt
- AI search agents may fetch every page Google may
- No nosnippet keeping pages out of AI Overviews
- Long pages are split into sections
- llms.txt has an H1 and links

Nothing to check for 4 more, because the site has none of what they look at:

- Home Organization lists its other profiles (sameAs)
- Products carry name, image and an Offer with price, currency and stock
- Local businesses carry name, address, phone and opening hours
- Services say what, by whom and where

## Counts

| Severity | Findings |
|---|---:|
| critical | 29 |
| high | 0 |
| medium | 60 |
| low | 311 |

## Details

### `http.not-200` (critical, 1, 1 page)

**Fix:** Either restore the page or remove it from the sitemap. If it moved, add a 301 to the new URL and update the sitemap.

**Verify:** Re-crawl: URL returns 200, or is absent from the sitemap and no internal link points to it

- `/government/consultations/civil-legal-aid-towards-a-sustainable-future/civil-legal-aid-towards-a-sustainable-future-consultation-response`: Returns 404 and is in the sitemap

### `html.thin-server-html` (low, 12, 12 pages)

**Fix:** Fine for a utility or reference page. If it is meant to rank, add substance; if not, consider noindex.

**Verify:** Re-crawl: at least 100 words in server HTML, or page is noindexed

- `/aaib-reports/piper-pa-24-250-g-ascj-10-september-1986`: Only 71 words of text in server HTML
- `/employment-appeal-tribunal-decisions/veolia-environmental-services-uk-v-mr-m-gumbs-ukeat-0487-12-ba`: Only 86 words of text in server HTML
- `/government/publications/cac-outcome-unite-the-union-glenvale-transport-limited/application-progress`: Only 94 words of text in server HTML
- `/government/publications/cma-board-meeting-minutes-july-2023`: Only 89 words of text in server HTML
- `/government/statistical-data-sets/table-11-top-twenty-recipients-dfid-bilateral-aid-excluding-humanitarian-assistance-2009-10-2011-12`: Only 89 words of text in server HTML
- `/government/statistics/retail-sales-great-britain-july-2021-time-series`: Only 86 words of text in server HTML
- `/hmrc-internal-manuals/business-income-manual/bim61551`: Only 48 words of text in server HTML
- `/hmrc-internal-manuals/company-taxation-manual/ctm08110`: Only 28 words of text in server HTML
- `/hmrc-internal-manuals/compliance-handbook/ch600100`: Only 43 words of text in server HTML
- `/hmrc-internal-manuals/sharepoint-tax-manuals-test-site/stmts3061`: Only 13 words of text in server HTML
- `/hmrc-internal-manuals/vat-civil-penalties/vcp11750`: Only 22 words of text in server HTML
- `/protected-food-drink-names/leflore-county-mississippi-delta`: Only 90 words of text in server HTML

### `robots.noindex-in-sitemap` (critical, 28, template: /employment-tribunal-decisions/ (24 of 24 pages))

**Fix:** If the page should rank, remove the noindex. If it should not, remove it from the sitemap. Never both.

**Verify:** Re-crawl: page is either indexable or absent from the sitemap

- `/employment-tribunal-decisions/k-newman-v-a-boxall-and-j-boxall-t-slash-a-sunkist-and-herons-mead-2601808-slash-2021` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/miss-a-flynn-v-synergy-vision-ltd-3331049-2018` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/miss-e-j-kwasna-v-glasgow-city-council-and-cordia-services-llp-4102335-slash-2017` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/miss-k-scarth-v-michael-pieris-michael-and-others-1806389-2019-and-others` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/miss-s-miller-v-kja-procurement-solutions-ltd-1807332-2017` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-d-rehm-v-churchill-s-confectionery-3325143-2017` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-e-abedi-v-dpd-local-uk-ltd-3303551-2018` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-h-lawrenson-v-greater-manchester-fire-rescue-authority-2405452-2016` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-h-querquouri-v-pan-haus-leisure-ltd-2301832-slash-2024` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-j-thomas-v-the-secretary-of-state-for-business-energy-and-industrial-strategy-and-carn-logistics-ltd-in-creditors-voluntary-liquidation-1402716-slash-2019` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-m-dominick-v-construction-and-fitout-solutions-ltd-in-creditors-voluntary-liquidation-1301311-slash-2021` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-p-bernard-v-b-and-m-retail-ltd-1604427-slash-2024` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-r-bayliss-v-chicago-rib-shack-group-ltd-2300292-slash-2020` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-s-frost-v-university-hospitals-plymouth-nhs-trust-1402572-2018` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mr-w-augustine-v-london-britannia-hotel-ltd-2207972-2016` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mrs-c-aldgate-v-lloyds-banking-group-3322312-2019` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mrs-c-davies-v-drive-ltd-1600470-slash-2020` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mrs-j-ravichandran-v-the-united-distributing-company-ltd-3325108-2017` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mrs-michelle-nicholls-administrator-of-the-estate-of-mr-j-davies-deceased-v-begbies-traynor-sy-llp-1811000-2018` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mrs-n-matthews-v-wellow-house-school-ltd-and-alpha-schools-ltd-2602686-2018` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/mrs-v-singh-v-kwik-let-properties-1305835-slash-2018` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/ms-c-a-sheridan-v-glasgow-city-council-4102079-slash-2019` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/ms-k-nicholson-brown-v-dyson-ltd-6012262-slash-2025` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/employment-tribunal-decisions/ms-l-tattershall-v-harmony-barnsley-ltd-1801482-2014` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- `/residential-property-tribunal-decisions/16-twenty-acres-road-bristol-bs10-6pl-chi-slash-00hb-slash-rtb-slash-2024-slash-0002` (noindex): Listed in the sitemap but carries noindex (noindex, nofollow)
- and 3 more (run with --full)

### `canonical.missing` (medium, 16, template: /hmrc-internal-manuals/ (16 of 16 pages))

**Fix:** Add <link rel="canonical" href="https://www.gov.uk/hmrc-internal-manuals/banking-manual/bkm303200"> (absolute, self-referencing).

**Verify:** Re-crawl: canonical present and absolute

- `/hmrc-internal-manuals/banking-manual/bkm303200`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/business-income-manual/bim61551`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/capital-gains-manual/cg67860`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/company-taxation-manual/ctm08110`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/compliance-handbook/ch600100`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/corporate-finance-manual/cfm50030`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/enquiry-manual/em3265`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/gas-for-road-fuel-use/hcogas200100`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/national-insurance-manual/nim07084`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/residential-property-developer-tax-manual/rpdt40300`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/sharepoint-tax-manuals-test-site/stmts3061`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/vaping-products-duty-and-vaping-duty-stamps-guidance/vpds042000`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/vat-civil-penalties/vcp11750`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/vat-supply-and-consideration/vatsc03590`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/vat-transfer-of-a-going-concern/vtogc5250`: No rel=canonical link, and the site links to URLs with query strings
- `/hmrc-internal-manuals/venture-capital-schemes-manual/vcm60340`: No rel=canonical link, and the site links to URLs with query strings

### `meta.description.duplicate` (medium, 4, 4 pages)

**Fix:** Write a description specific to this page's content.

**Verify:** Re-crawl: no other indexable page carries the same description

- `/armed-forces-covenant-businesses/dunmow-skips-ltd`: Meta description is shared by 2 indexable pages
- `/armed-forces-covenant-businesses/millbray-group`: Meta description is shared by 2 indexable pages
- `/government/publications/dwp-payments-over-25000-for-2017`: Meta description is shared by 2 indexable pages
- `/government/publications/hmcts-spending-over-25000-2021`: Meta description is shared by 2 indexable pages

### `links.redirected-internal` (low, 12, 12 pages)

**Fix:** Repoint each link at its final URL (`data.redirected[].finalUrl`). Keep the redirect itself for external links.

**Verify:** Re-crawl: internal links on the page resolve with no redirect

By target (17 distinct URLs explain 12 pages):

| Target | Status | Cause | Replacement | Linked from |
|---|---|---|---|---:|
| `/health-and-social-care/vaccinations-for-covid-19` | 301 | redirect | `/coronavirus` | 2 |
| `/health-and-social-care/covid-19` | 301 | redirect | `/coronavirus` | 2 |
| `/government/publications/intellectual-property-for-business` | 301 | redirect | `/government/publications/business-tools-and-training` | 1 |
| `/government/publications/ipo-events-calendar/ipo-events-calendar` | 301 | redirect | `/government/publications/business-events` | 1 |
| `/government/publications/maib-safety-digest-volume-2-2019` | 301 | redirect | `/government/publications/maib-safety-digests-15-19` | 1 |
| `/government/policies/maintaining-uk-energy-security--2/supporting-pages/electricity-market-reform` | 301 | redirect | `/government/publications/2010-to-2015-government-policy-uk-energy-security/2010-to-2015-government-policy-uk-energy-security` | 1 |
| `/government/policies/protecting-animal-welfare/supporting-pages/dangerous-dogs` | 301 | redirect | `/government/publications/2010-to-2015-government-policy-animal-welfare/2010-to-2015-government-policy-animal-welfare` | 1 |
| `/guidance/pe-and-sport-premium-for-primary-schools` | 301 | redirect | `/government/publications/pe-and-sport-premium-for-primary-schools` | 1 |
| `/government/publications/academy-trust-financial-management-good-practice-guides/local-government-pension-scheme-lgps` | 301 | redirect | `/government/collections/academy-trust-financial-management-good-practice-guides` | 1 |
| `/government/publications/academies-budget-forecast-return-guide-to-using-the-online-form` | 301 | redirect | `/government/publications/academies-budget-forecast-return-guides-to-using-the-online-form` | 1 |
| `/government/publications/academies-budget-forecast-return-guide-to-using-the-online-form/bfr-ict-guidance` | 301 | redirect | `/government/publications/academies-budget-forecast-return-guides-to-using-the-online-form` | 1 |
| `/government/publications/academies-budget-forecast-return-guide-to-using-the-online-form/academies-budget-forecast-guidance-for-completing-the-online-form` | 301 | redirect | `/government/publications/academies-budget-forecast-return-guides-to-using-the-online-form/academies-budget-forecast-guidance-for-completing-the-online-form` | 1 |
| `/government/publications/academies-budget-forecast-return-guide-to-using-the-online-form/re-brokerage-of-academies` | 301 | redirect | `/government/publications/academies-budget-forecast-return-guides-to-using-the-online-form/re-brokerage-of-academies` | 1 |
| `/government/publications/rent-standard` | 301 | redirect | `/government/collections/rent-standard-and-guidance` | 1 |
| `/health-and-social-care/testing-for-covid-19` | 301 | redirect | `/coronavirus` | 1 |
| `/government/publications/rape-and-sexual-assault-abroad-returning-to-the-uk` | 301 | redirect | `/guidance/victim-of-rape-and-sexual-assault-abroad` | 1 |
| `/government/publications/reform-to-corporation-tax-loss-relief-draft-guidance` | 301 | redirect | `/guidance/corporation-tax-calculating-and-claiming-a-loss` | 1 |

- `/government/news/intellectual-property-clinics`: 2 internal links go through a redirect, e.g. https://www.gov.uk/government/publications/intellectual-property-for-business -> https://www.gov.uk/government/publications/business-tools-and-training
- `/government/news/maib-safety-digest-22019-published`: 1 internal link go through a redirect, e.g. https://www.gov.uk/government/publications/maib-safety-digest-volume-2-2019 -> https://www.gov.uk/government/publications/maib-safety-digests-15-19
- `/government/news/new-energy-reforms-to-support-250000-jobs-keep-bills-down-and-produce-cleaner-energy`: 1 internal link go through a redirect, e.g. https://www.gov.uk/government/policies/maintaining-uk-energy-security--2/supporting-pages/electricity-market-reform -> https://www.gov.uk/government/publications/2010-to-2015-government-policy-uk-energy-security/2010-to-2015-government-policy-uk-energy-security
- `/government/news/owners-of-dogs-who-kill-could-face-14-years-imprisonment`: 1 internal link go through a redirect, e.g. https://www.gov.uk/government/policies/protecting-animal-welfare/supporting-pages/dangerous-dogs -> https://www.gov.uk/government/publications/2010-to-2015-government-policy-animal-welfare/2010-to-2015-government-policy-animal-welfare
- `/government/news/uk-will-provide-vaccines-to-cop26-delegates`: 1 internal link go through a redirect, e.g. https://www.gov.uk/health-and-social-care/vaccinations-for-covid-19 -> https://www.gov.uk/coronavirus
- `/government/publications/esfa-update-1-may-2024/esfa-update-academies-1-may-2024`: 6 internal links go through a redirect, e.g. https://www.gov.uk/guidance/pe-and-sport-premium-for-primary-schools -> https://www.gov.uk/government/publications/pe-and-sport-premium-for-primary-schools
- `/government/publications/letter-to-registered-providers-data-requirements-for-2024-25/ceo-letter-re-202425-rsh-data-requirements-small-providers`: 1 internal link go through a redirect, e.g. https://www.gov.uk/government/publications/rent-standard -> https://www.gov.uk/government/collections/rent-standard-and-guidance
- `/government/publications/spi-m-o-consensus-view-on-the-potential-relaxing-of-social-distancing-measures-4-may-2020`: 1 internal link go through a redirect, e.g. https://www.gov.uk/health-and-social-care/covid-19 -> https://www.gov.uk/coronavirus
- `/government/publications/university-of-bristol-strategies-for-reducing-covid-19-transmission-with-social-distancing-measures-5-may-2020`: 1 internal link go through a redirect, e.g. https://www.gov.uk/health-and-social-care/covid-19 -> https://www.gov.uk/coronavirus
- `/government/speeches/our-vaccination-programme-is-a-national-success-story`: 2 internal links go through a redirect, e.g. https://www.gov.uk/health-and-social-care/testing-for-covid-19 -> https://www.gov.uk/coronavirus
- `/guidance/madagascar-information-for-victims-of-rape-and-sexual-assault`: 1 internal link go through a redirect, e.g. https://www.gov.uk/government/publications/rape-and-sexual-assault-abroad-returning-to-the-uk -> https://www.gov.uk/guidance/victim-of-rape-and-sexual-assault-abroad
- `/hmrc-internal-manuals/banking-manual/bkm303200`: 1 internal link go through a redirect, e.g. https://www.gov.uk/government/publications/reform-to-corporation-tax-loss-relief-draft-guidance -> https://www.gov.uk/guidance/corporation-tax-calculating-and-claiming-a-loss

### `http.origin-redirect` (low, 1, 1 page)

**Fix:** Redirect http://gov.uk/ straight to https://www.gov.uk/ with a single 301 (host and scheme in one rule). On Cloudflare: one redirect rule or Always Use HTTPS plus a www rule that targets https directly.

**Verify:** Re-crawl: each origin variant reaches the canonical origin in at most one hop

- `http://gov.uk/`: http://gov.uk/ takes 2 hops to reach https://www.gov.uk/

### `meta.description.missing` (medium, 40, 40 pages)

**Fix:** Add a meta description of 120 to 155 characters that states what the page offers and who it is for. Summarise the first paragraph, do not stuff keywords.

**Verify:** Re-crawl: meta description present, 50 to 160 characters, unique across indexable pages

- `/aaib-reports/freeman-can-jabiru-sk-g-byfc-26-july-2008`: No meta description
- `/aaib-reports/piper-pa-24-250-g-ascj-10-september-1986`: No meta description
- `/government/publications/bh20-6at-colmar-construction-poole-limited-environmental-permit-application-advertisement/bh20-6at-colmar-construction-poole-limited-environmental-permit-application`: No meta description
- `/government/publications/breedon-aggregates-england-limited-application-made-to-abstract-take-water/breedon-aggregates-england-limited-application-made-to-abstract-take-water`: No meta description
- `/government/publications/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005`: No meta description
- `/government/publications/cac-outcome-unite-the-union-glenvale-transport-limited/application-progress`: No meta description
- `/government/publications/compliance-monitor-cm-overview-and-application-process/compliance-monitor-cm-overview-and-application-process`: No meta description
- `/government/publications/corporation-tax-deductions-for-contributions-to-grassroots-sport/corporation-tax-deductions-for-contributions-to-grassroots-sport`: No meta description
- `/government/publications/esfa-update-1-may-2024/esfa-update-academies-1-may-2024`: No meta description
- `/government/publications/freedom-of-information-responses-from-the-mhra-week-commencing-28-june-2021/freedom-of-information-request-on-whether-the-covid-19-vaccine-rollout-involves-the-administration-of-a-placebo-foi-21-687`: No meta description
- `/government/publications/future-of-tv-distribution-stakeholder-forum-minutes/future-of-tv-distribution-stakeholder-forum-minutes-final-plenary-meeting-15-december-2025`: No meta description
- `/government/publications/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001`: No meta description
- `/government/publications/henley-junior-triathlon-2018-river-restriction-notice/henley-junior-triathlon-2018-river-restriction-notice`: No meta description
- `/government/publications/letter-to-registered-providers-data-requirements-for-2024-25/ceo-letter-re-202425-rsh-data-requirements-small-providers`: No meta description
- `/government/publications/pe19-6yf-skanska-uk-plc-environmental-permit-application-advertisement-eprkb3456tga001/pe19-6yf-skanska-uk-plc-environmental-permit-application-advertisement-eprkb3456tga001`: No meta description
- `/government/publications/registered-building-inspectors-professional-codes-and-standards/code-of-conduct-for-registered-building-inspectors`: No meta description
- `/government/publications/st4-4db-murfitts-industries-limited-environmental-permit-application-advertisement-eprwe1730aba001/st4-4db-murfitts-industries-limited-environmental-permit-application-advertisement-eprwe1730aba001`: No meta description
- `/government/publications/statutory-instruments-relating-to-eu-exit/customs-statutory-instruments`: No meta description
- `/government/publications/work-and-health-programme-provider-memos-2018/provider-memo-83-amendments-to-work-and-health-programme-including-jets-provider-guidance`: No meta description
- `/government/publications/wr5-3hr-living-space-housing-limited-environmental-permit-application-advertisement-eprvb3794naa001/wr5-3hr-living-space-housing-limited-environmental-permit-application-advertisement-eprvb3794naa001`: No meta description
- `/government/statistics/women-and-the-criminal-justice-system-2025/statistics-on-women-and-the-criminal-justice-system-2025-html`: No meta description
- `/hmrc-internal-manuals/banking-manual/bkm303200`: No meta description
- `/hmrc-internal-manuals/business-income-manual/bim61551`: No meta description
- `/hmrc-internal-manuals/capital-gains-manual/cg67860`: No meta description
- `/hmrc-internal-manuals/company-taxation-manual/ctm08110`: No meta description
- and 15 more (run with --full)

### `schema.article-incomplete` (low, 74, 74 pages)

**Fix:** Fill the missing properties from what the page already shows: headline from the h1, author as a Person with name and url, datePublished and dateModified in ISO 8601 from the CMS. If the page shows no date or author, ask the owner rather than invent one.

**Verify:** Re-crawl: the Article node has headline, datePublished, dateModified and author

- `/aaib-reports/freeman-can-jabiru-sk-g-byfc-26-july-2008`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/aaib-reports/piper-pa-24-250-g-ascj-10-september-1986`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/armed-forces-covenant-businesses/dunmow-skips-ltd`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/armed-forces-covenant-businesses/millbray-group`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/asylum-support-tribunal-decisions/bm-v-secretary-of-state-for-the-home-department-as-14-02-31105`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/asylum-support-tribunal-decisions/zn-v-secretary-of-state-for-the-home-department-as-17-09-37288`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/business-finance-support/business-lincolnshire-high-growth-accelerator`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/employment-appeal-tribunal-decisions/veolia-environmental-services-uk-v-mr-m-gumbs-ukeat-0487-12-ba`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/case-studies/mdg-6-bringing-care-to-communities-in-ethiopia`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/collections/teaching-excellence-framework`: Article structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/british-czech-nuclear-forum`: NewsArticle structured data is missing headline, author: answer engines weigh who wrote a page and how fresh it is
- `/government/news/changes-to-key-stage-2-assessment-dates-in-2023`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/commodore-royal-fleet-auxiliary-visits-rfa-lyme-bay-in-bahrain`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/fco-minister-shows-continued-uk-support-to-libyan-people-on-trip-to-region`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/government-announces-55-million-to-repair-calderdale-bridge`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/intellectual-property-clinics`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/knifepoint-robbers-have-sentences-increased`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/maib-safety-digest-22019-published`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/new-advice-to-help-savers-make-the-most-of-their-pensions`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/new-energy-reforms-to-support-250000-jobs-keep-bills-down-and-produce-cleaner-energy`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/owners-of-dogs-who-kill-could-face-14-years-imprisonment`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/paul-satoor-takes-up-leadership-of-dvsa`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/sellafields-helping-hand-for-gardening-charity`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/tackling-child-sexual-exploitation-must-be-a-priority-says-minister`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- `/government/news/the-story-of-government-science-and-engineering`: NewsArticle structured data is missing headline: answer engines weigh who wrote a page and how fresh it is
- and 49 more (run with --full)

### `og.missing` (low, 40, 40 pages)

**Fix:** Add og:title (reuse the title), og:description (reuse the meta description) and og:image (1200x630, absolute URL).

**Verify:** Re-crawl: og:title, og:description and og:image all present

- `/aaib-reports/freeman-can-jabiru-sk-g-byfc-26-july-2008`: Missing og:description
- `/aaib-reports/piper-pa-24-250-g-ascj-10-september-1986`: Missing og:description
- `/government/publications/bh20-6at-colmar-construction-poole-limited-environmental-permit-application-advertisement/bh20-6at-colmar-construction-poole-limited-environmental-permit-application`: Missing og:description
- `/government/publications/breedon-aggregates-england-limited-application-made-to-abstract-take-water/breedon-aggregates-england-limited-application-made-to-abstract-take-water`: Missing og:description
- `/government/publications/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005`: Missing og:description
- `/government/publications/cac-outcome-unite-the-union-glenvale-transport-limited/application-progress`: Missing og:description
- `/government/publications/compliance-monitor-cm-overview-and-application-process/compliance-monitor-cm-overview-and-application-process`: Missing og:description
- `/government/publications/corporation-tax-deductions-for-contributions-to-grassroots-sport/corporation-tax-deductions-for-contributions-to-grassroots-sport`: Missing og:description
- `/government/publications/esfa-update-1-may-2024/esfa-update-academies-1-may-2024`: Missing og:description
- `/government/publications/freedom-of-information-responses-from-the-mhra-week-commencing-28-june-2021/freedom-of-information-request-on-whether-the-covid-19-vaccine-rollout-involves-the-administration-of-a-placebo-foi-21-687`: Missing og:description
- `/government/publications/future-of-tv-distribution-stakeholder-forum-minutes/future-of-tv-distribution-stakeholder-forum-minutes-final-plenary-meeting-15-december-2025`: Missing og:description
- `/government/publications/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001`: Missing og:description
- `/government/publications/henley-junior-triathlon-2018-river-restriction-notice/henley-junior-triathlon-2018-river-restriction-notice`: Missing og:description
- `/government/publications/letter-to-registered-providers-data-requirements-for-2024-25/ceo-letter-re-202425-rsh-data-requirements-small-providers`: Missing og:description
- `/government/publications/pe19-6yf-skanska-uk-plc-environmental-permit-application-advertisement-eprkb3456tga001/pe19-6yf-skanska-uk-plc-environmental-permit-application-advertisement-eprkb3456tga001`: Missing og:description
- `/government/publications/registered-building-inspectors-professional-codes-and-standards/code-of-conduct-for-registered-building-inspectors`: Missing og:description
- `/government/publications/st4-4db-murfitts-industries-limited-environmental-permit-application-advertisement-eprwe1730aba001/st4-4db-murfitts-industries-limited-environmental-permit-application-advertisement-eprwe1730aba001`: Missing og:description
- `/government/publications/statutory-instruments-relating-to-eu-exit/customs-statutory-instruments`: Missing og:description
- `/government/publications/work-and-health-programme-provider-memos-2018/provider-memo-83-amendments-to-work-and-health-programme-including-jets-provider-guidance`: Missing og:description
- `/government/publications/wr5-3hr-living-space-housing-limited-environmental-permit-application-advertisement-eprvb3794naa001/wr5-3hr-living-space-housing-limited-environmental-permit-application-advertisement-eprvb3794naa001`: Missing og:description
- `/government/statistics/women-and-the-criminal-justice-system-2025/statistics-on-women-and-the-criminal-justice-system-2025-html`: Missing og:description
- `/hmrc-internal-manuals/banking-manual/bkm303200`: Missing og:title, og:description
- `/hmrc-internal-manuals/business-income-manual/bim61551`: Missing og:title, og:description
- `/hmrc-internal-manuals/capital-gains-manual/cg67860`: Missing og:title, og:description
- `/hmrc-internal-manuals/company-taxation-manual/ctm08110`: Missing og:title, og:description
- and 15 more (run with --full)

### `images.alt-missing` (low, 19, 19 pages)

**Fix:** Add alt text describing the image content. Use alt="" only for purely decorative images.

**Verify:** Re-crawl: every <img> has an alt attribute

- `/government/publications/bh20-6at-colmar-construction-poole-limited-environmental-permit-application-advertisement/bh20-6at-colmar-construction-poole-limited-environmental-permit-application`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/breedon-aggregates-england-limited-application-made-to-abstract-take-water/breedon-aggregates-england-limited-application-made-to-abstract-take-water`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/cac-outcome-unite-the-union-glenvale-transport-limited/application-progress`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/compliance-monitor-cm-overview-and-application-process/compliance-monitor-cm-overview-and-application-process`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/corporation-tax-deductions-for-contributions-to-grassroots-sport/corporation-tax-deductions-for-contributions-to-grassroots-sport`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/esfa-update-1-may-2024/esfa-update-academies-1-may-2024`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/freedom-of-information-responses-from-the-mhra-week-commencing-28-june-2021/freedom-of-information-request-on-whether-the-covid-19-vaccine-rollout-involves-the-administration-of-a-placebo-foi-21-687`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/future-of-tv-distribution-stakeholder-forum-minutes/future-of-tv-distribution-stakeholder-forum-minutes-final-plenary-meeting-15-december-2025`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/henley-junior-triathlon-2018-river-restriction-notice/henley-junior-triathlon-2018-river-restriction-notice`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/letter-to-registered-providers-data-requirements-for-2024-25/ceo-letter-re-202425-rsh-data-requirements-small-providers`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/pe19-6yf-skanska-uk-plc-environmental-permit-application-advertisement-eprkb3456tga001/pe19-6yf-skanska-uk-plc-environmental-permit-application-advertisement-eprkb3456tga001`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/registered-building-inspectors-professional-codes-and-standards/code-of-conduct-for-registered-building-inspectors`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/st4-4db-murfitts-industries-limited-environmental-permit-application-advertisement-eprwe1730aba001/st4-4db-murfitts-industries-limited-environmental-permit-application-advertisement-eprwe1730aba001`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/statutory-instruments-relating-to-eu-exit/customs-statutory-instruments`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/work-and-health-programme-provider-memos-2018/provider-memo-83-amendments-to-work-and-health-programme-including-jets-provider-guidance`: 1 of 1 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/wr5-3hr-living-space-housing-limited-environmental-permit-application-advertisement-eprvb3794naa001/wr5-3hr-living-space-housing-limited-environmental-permit-application-advertisement-eprvb3794naa001`: 1 of 2 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/statistics/women-and-the-criminal-justice-system-2025/statistics-on-women-and-the-criminal-justice-system-2025-html`: 1 of 11 images have no alt attribute, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png

### `ai.llms-txt-missing` (low, 1, 1 page)

**Fix:** Add /llms.txt: an H1 with the site name, a one-paragraph summary, then H2 sections linking the key pages with one-line descriptions. Generate it from the sitemap.

**Verify:** Re-crawl: /llms.txt returns 200, starts with an H1 and links at least one page

- `/llms.txt`: No /llms.txt (404)

### `schema.home-missing-org` (low, 1, 1 page)

**Fix:** Add a JSON-LD block with Organization (name, url, logo, sameAs) and WebSite (name, url). Use real values from the site footer and social links.

**Verify:** Re-crawl: home page JSON-LD includes Organization or WebSite

- `/`: Home page has no Organization or WebSite structured data

### `title.length` (low, 70, 70 pages)

**Fix:** Trim to 60 characters or fewer, keeping the primary query at the front. News headlines may be left as written, or run with --profile news.

**Verify:** Re-crawl: title is 10 to 70 characters

- `/asylum-support-tribunal-decisions/bm-v-secretary-of-state-for-the-home-department-as-14-02-31105`: Title is 72 characters: "BM v Secretary of State for the Home Department: AS/14/02/31105 - GOV.UK"
- `/asylum-support-tribunal-decisions/zn-v-secretary-of-state-for-the-home-department-as-17-09-37288`: Title is 72 characters: "ZN v Secretary of State for the Home Department: AS/17/09/37288 - GOV.UK"
- `/employment-appeal-tribunal-decisions/veolia-environmental-services-uk-v-mr-m-gumbs-ukeat-0487-12-ba`: Title is 72 characters: "Veolia Environmental Services UK v Mr M Gumbs: UKEAT/0487/12/BA - GOV.UK"
- `/government/news/commodore-royal-fleet-auxiliary-visits-rfa-lyme-bay-in-bahrain`: Title is 71 characters: "Commodore Royal Fleet Auxiliary visits RFA Lyme Bay in Bahrain - GOV.UK"
- `/government/news/fco-minister-shows-continued-uk-support-to-libyan-people-on-trip-to-region`: Title is 83 characters: "FCO Minister shows continued UK support to Libyan people on trip to region - GOV.UK"
- `/government/news/new-energy-reforms-to-support-250000-jobs-keep-bills-down-and-produce-cleaner-energy`: Title is 95 characters: "New energy reforms to support 250,000 jobs, keep bills down and produce cleaner energy - GOV.UK"
- `/government/news/tackling-child-sexual-exploitation-must-be-a-priority-says-minister`: Title is 77 characters: "Tackling child sexual exploitation must be a priority, says minister - GOV.UK"
- `/government/news/uk-works-with-mexico-to-mitigate-the-threats-of-climate-change`: Title is 71 characters: "UK works with Mexico to mitigate the threats of climate change - GOV.UK"
- `/government/publications/ba21-3pr-severn-trent-services-water-and-sewerage-environmental-permit-application-advertisement-eprnp3520spa001`: Title is 141 characters: "[Withdrawn] BA21 3PR, Severn Trent Services (Water and Sewerage): environmental permit application advertisement - EPR/NP3520SP/A001 - GOV.UK"
- `/government/publications/bh20-6at-colmar-construction-poole-limited-environmental-permit-application-advertisement/bh20-6at-colmar-construction-poole-limited-environmental-permit-application`: Title is 100 characters: "[Withdrawn] BH20 6AT, Colmar Construction (Poole) Limited: environmental permit application - GOV.UK"
- `/government/publications/breedon-aggregates-england-limited-application-made-to-abstract-take-water/breedon-aggregates-england-limited-application-made-to-abstract-take-water`: Title is 98 characters: "[Withdrawn] Breedon Aggregates England Limited: application made to abstract (take) water - GOV.UK"
- `/government/publications/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005`: Title is 121 characters: "[Withdrawn] CA4 0PZ, Birchwood Farms Limited: environmental permit application advertisement - EPR/UP3533UV/V005 - GOV.UK"
- `/government/publications/corporation-tax-deductions-for-contributions-to-grassroots-sport/corporation-tax-deductions-for-contributions-to-grassroots-sport`: Title is 74 characters: "Corporation Tax: deductions for contributions to grassroots sport - GOV.UK"
- `/government/publications/de73-7gt-swarkestone-pcc-environmental-permit-application-advertisement-eprpb3092aua001`: Title is 113 characters: "[Withdrawn] DE73 7GT, Swarkestone PCC: environmental permit application advertisement- EPR/PB3092AU/A001 - GOV.UK"
- `/government/publications/decision-for-mariusz-sliwinski-oh2047379-mariusz-sliwinski-transport-manager-mariusz-sliwinski-driver-conjoined-public-inquiry-and-driver-c`: Title is 174 characters: "Decision for Mariusz Sliwinski (OH2047379) & Mariusz Sliwinski (Transport Manager) & Mariusz Sliwinski (Driver). Conjoined Public Inquiry and Driver Conduct Hearings - GOV.UK"
- `/government/publications/declare-that-youre-qualified-to-provide-immigration-advice-or-immigration-services-form-iaut7`: Title is 104 characters: "Declare that you're qualified to provide immigration advice or immigration services: Form IAUT7 - GOV.UK"
- `/government/publications/dn21-4jt-ashcourt-lincolnshire-limited-environmental-permit-application-advertisement-eprgb3535rqv004`: Title is 118 characters: "DN21 4JT, Ashcourt (Lincolnshire) Limited: environmental permit application advertisement - EPR/GB3535RQ/V004 - GOV.UK"
- `/government/publications/dn41-8dr-polynt-composites-uk-limited-environmental-permit-issued-eprnp3807saa001`: Title is 96 characters: "DN41 8DR, Polynt Composites UK Limited: environmental permit issued - EPR/NP3807SA/A001 - GOV.UK"
- `/government/publications/freedom-of-information-responses-from-the-mhra-week-commencing-28-june-2021/freedom-of-information-request-on-whether-the-covid-19-vaccine-rollout-involves-the-administration-of-a-placebo-foi-21-687`: Title is 133 characters: "Freedom of Information request on whether the COVID-19 vaccine rollout involves the administration of a placebo (FOI 21-687) - GOV.UK"
- `/government/publications/future-of-tv-distribution-stakeholder-forum-minutes/future-of-tv-distribution-stakeholder-forum-minutes-final-plenary-meeting-15-december-2025`: Title is 102 characters: "Future of TV Distribution Stakeholder Forum: Minutes Final plenary meeting - 15 December 2025 - GOV.UK"
- `/government/publications/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001/fy6-7la-national-highways-limited-environmental-permit-application-advertisement-epryp3729pxa001`: Title is 123 characters: "[Withdrawn] FY6 7LA, National Highways Limited: environmental permit application advertisement - EPR/YP3729PX/A001 - GOV.UK"
- `/government/publications/henley-junior-triathlon-2018-river-restriction-notice/henley-junior-triathlon-2018-river-restriction-notice`: Title is 75 characters: "[Withdrawn] Henley junior triathlon 2018: river restriction notice - GOV.UK"
- `/government/publications/home-office-funding-expenditure-to-a-number-of-faith-based-organisations-in-2005-2006`: Title is 97 characters: "Home Office funding/expenditure to a number of faith based organisations in 2005 – 2006. - GOV.UK"
- `/government/publications/impact-assessment-opinion-amendment-to-the-financial-services-banking-reform-act-restricting-charges-for-high-cost-short-term-credit`: Title is 146 characters: "Impact assessment opinion: Amendment to the Financial Services (Banking Reform) Act - restricting charges for high-cost short-term credit - GOV.UK"
- `/government/publications/inactivated-polio-vaccine-ipv-booster-information-for-healthcare-practitioners`: Title is 91 characters: "Inactivated polio vaccine (IPV) catch-up: information for healthcare practitioners - GOV.UK"
- and 45 more (run with --full)

### `images.dimensions-missing` (low, 45, 45 pages)

**Fix:** Add width and height attributes (or a CSS aspect-ratio) to every <img> so the browser reserves the space before the image loads. This is the most common cause of layout shift (CLS).

**Verify:** Re-crawl: every <img> has width and height or an aspect-ratio

- `/government/case-studies/mdg-6-bringing-care-to-communities-in-ethiopia`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37db1ded915d5a62fdc758/s300_DFID-default-image-v2.jpg
- `/government/news/british-czech-nuclear-forum`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a616263ed915d0afc460ab1/s300_Business_is_GREAT__960x640.jpg
- `/government/news/changes-to-key-stage-2-assessment-dates-in-2023`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37da9de5274a79051c9169/s300_generic_STA_pic.jpg
- `/government/news/commodore-royal-fleet-auxiliary-visits-rfa-lyme-bay-in-bahrain`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a61c60140f0b60abc675fa0/s300_Commodore_Royal_Fleet_Auxiliary_visits_RFA_Lyme_Bay_in_Bahrain.jpg
- `/government/news/fco-minister-shows-continued-uk-support-to-libyan-people-on-trip-to-region`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37dae240f0b649cceb1839/s300_Main-building-gov.uk.jpg
- `/government/news/government-announces-55-million-to-repair-calderdale-bridge`: 2 of 2 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a60e988ed915d7dfea692ca/s300_960-elland-bridge.jpg
- `/government/news/intellectual-property-clinics`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37db30ed915d5a62fdc77d/s300_ipo-default.jpg
- `/government/news/knifepoint-robbers-have-sentences-increased`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5cf9390040f0b663fe94e552/s300_RCJ_AS_3.jpg
- `/government/news/maib-safety-digest-22019-published`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5d92f783e5274a2fb4da485b/s300_SDWebPic.png
- `/government/news/new-advice-to-help-savers-make-the-most-of-their-pensions`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37dab040f0b649cfaf7b4b/s300_dwp-caxton-house-logo-960.jpg
- `/government/news/new-energy-reforms-to-support-250000-jobs-keep-bills-down-and-produce-cleaner-energy`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37db14ed915d5a5f966071/s300_department-of-energy-climate-change.jpg
- `/government/news/owners-of-dogs-who-kill-could-face-14-years-imprisonment`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a6205e9e5274a0a3ad8ffee/s300_beware-dog-ts-92237472.jpg
- `/government/news/paul-satoor-takes-up-leadership-of-dvsa`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a60d92de5274a443e004df4/s300_paul_satoor.jpg
- `/government/news/sellafields-helping-hand-for-gardening-charity`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5d53cbbced915d7647f7ecf7/s300_Grassroots_web.jpg
- `/government/news/tackling-child-sexual-exploitation-must-be-a-priority-says-minister`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/69de23bb3e81003ae042250c/s300_DfE_Sanctuary_Building_London_office.jpeg
- `/government/news/the-story-of-government-science-and-engineering`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a60c531e5274a443e003971/s300_gse-story-960.jpg
- `/government/news/two-years-to-go-until-london-2012-paralympic-games`: 2 of 2 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/5a37dae240f0b649cceb1839/s300_Main-building-gov.uk.jpg
- `/government/news/uk-joint-squadron-deploys-typhoon-jets-to-qatar`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/63495d468fa8f5346732690e/s300_ministry-of-defence-building.jpg
- `/government/news/uk-will-provide-vaccines-to-cop26-delegates`: 1 of 1 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/60db86c18fa8f50abb3261fa/s300_Logoew1__2_.JPG
- `/government/news/uk-works-with-mexico-to-mitigate-the-threats-of-climate-change`: 4 of 4 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/6568d8b25936bb000d31680a/s300_Screenshot_20231128-145241_Video_Player.jpg
- `/government/publications/bh20-6at-colmar-construction-poole-limited-environmental-permit-application-advertisement/bh20-6at-colmar-construction-poole-limited-environmental-permit-application`: 2 of 2 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/61fd3365e90e0768a8e97523/environment-agency-logo-480w.png
- `/government/publications/breedon-aggregates-england-limited-application-made-to-abstract-take-water/breedon-aggregates-england-limited-application-made-to-abstract-take-water`: 2 of 2 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/61fd3365e90e0768a8e97523/environment-agency-logo-480w.png
- `/government/publications/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005/ca4-0pz-birchwood-farms-limited-environmental-permit-application-advertisement-eprup3533uvv005`: 2 of 2 images have no width and height, e.g. https://assets.publishing.service.gov.uk/media/61fd3365e90e0768a8e97523/environment-agency-logo-480w.png
- `/government/publications/cac-outcome-unite-the-union-glenvale-transport-limited/application-progress`: 1 of 1 images have no width and height, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- `/government/publications/compliance-monitor-cm-overview-and-application-process/compliance-monitor-cm-overview-and-application-process`: 1 of 1 images have no width and height, e.g. /assets/frontend/open-government-licence-min-93b6a51b518ff99714a1aa2a7d2162735c155ec3cb073c75fb88b2a332fa83d3.png
- and 20 more (run with --full)

### `meta.description.length` (low, 20, 20 pages)

**Fix:** Trim to 155 characters, front-loading the value.

**Verify:** Re-crawl: description is 50 to 160 characters

- `/armed-forces-covenant-businesses/dunmow-skips-ltd`: Meta description is 249 characters
- `/armed-forces-covenant-businesses/millbray-group`: Meta description is 249 characters
- `/business-finance-support/business-lincolnshire-high-growth-accelerator`: Meta description is 207 characters
- `/government/news/changes-to-key-stage-2-assessment-dates-in-2023`: Meta description is 191 characters
- `/government/news/new-energy-reforms-to-support-250000-jobs-keep-bills-down-and-produce-cleaner-energy`: Meta description is 49 characters
- `/government/organisations/office-for-product-safety-and-standards/about/our-governance`: Meta description is 38 characters
- `/government/publications/ba21-3pr-severn-trent-services-water-and-sewerage-environmental-permit-application-advertisement-eprnp3520spa001`: Meta description is 170 characters
- `/government/publications/decision-for-mariusz-sliwinski-oh2047379-mariusz-sliwinski-transport-manager-mariusz-sliwinski-driver-conjoined-public-inquiry-and-driver-c`: Meta description is 222 characters
- `/government/publications/disability-action-plan`: Meta description is 183 characters
- `/government/publications/dwp-payments-over-25000-for-2017`: Meta description is 46 characters
- `/government/publications/hmcts-spending-over-25000-2021`: Meta description is 46 characters
- `/government/publications/impact-assessment-opinion-amendment-to-the-financial-services-banking-reform-act-restricting-charges-for-high-cost-short-term-credit`: Meta description is 162 characters
- `/government/publications/setting-company-car-tax-cct-rates-for-the-3-years-to-2019-to-2020`: Meta description is 185 characters
- `/government/publications/spi-m-o-consensus-view-on-the-potential-relaxing-of-social-distancing-measures-4-may-2020`: Meta description is 168 characters
- `/government/publications/university-of-bristol-strategies-for-reducing-covid-19-transmission-with-social-distancing-measures-5-may-2020`: Meta description is 44 characters
- `/government/speeches/our-vaccination-programme-is-a-national-success-story`: Meta description is 194 characters
- `/government/statistics/announcements/fe-choices-learner-satisfaction-data-2014-to-2015`: Meta description is 630 characters
- `/government/statistics/announcements/housing-price-affordability-tables-england-update-to-2015`: Meta description is 471 characters
- `/government/statistics/patients-registered-at-a-gp-practice-january-2021`: Meta description is 362 characters
- `/protected-food-drink-names/leflore-county-mississippi-delta`: Meta description is 26 characters

### `h1.multiple` (low, 16, template: /hmrc-internal-manuals/ (16 of 16 pages))

**Fix:** Keep one <h1> for the page topic, demote the rest to <h2>.

**Verify:** Re-crawl: exactly one <h1>

- `/hmrc-internal-manuals/banking-manual/bkm303200`: 2 <h1> elements: "Banking Manual", "BKM303200 - Bank loss restriction: carried-forward reliefs to which restriction applies: relevant carried forward losses – amount available - pre-1 April 2017"
- `/hmrc-internal-manuals/business-income-manual/bim61551`: 2 <h1> elements: "Business Income Manual", "BIM61551 - Particular trades: Lloyd’s underwriters"
- `/hmrc-internal-manuals/capital-gains-manual/cg67860`: 2 <h1> elements: "Capital Gains Manual", "CG67860 - Reliefs: employee-ownership trusts: 'disqualifying events': clawback from vendor period"
- `/hmrc-internal-manuals/company-taxation-manual/ctm08110`: 2 <h1> elements: "Company Taxation Manual", "CTM08110 - Corporation Tax: management expenses: company status - development corporations"
- `/hmrc-internal-manuals/compliance-handbook/ch600100`: 2 <h1> elements: "Compliance Handbook", "CH600100 - The One to Many approach: introduction: contents"
- `/hmrc-internal-manuals/corporate-finance-manual/cfm50030`: 2 <h1> elements: "Corporate Finance Manual", "CFM50030 - Derivative contracts: introduction: scope"
- `/hmrc-internal-manuals/enquiry-manual/em3265`: 2 <h1> elements: "Enquiry Manual", "EM3265 - Discovery: operational restrictions"
- `/hmrc-internal-manuals/gas-for-road-fuel-use/hcogas200100`: 2 <h1> elements: "Gas for road fuel use", "HCOGAS200100 - Background: System Objectives"
- `/hmrc-internal-manuals/national-insurance-manual/nim07084`: 2 <h1> elements: "National Insurance Manual", "NIM07084 - Class 1 NICs: Payments made under employment legislation - Insolvency of employer - Payments made out of the National Insurance Fund - What is and is not earnings for NICs purposes"
- `/hmrc-internal-manuals/residential-property-developer-tax-manual/rpdt40300`: 2 <h1> elements: "Residential Property Developer Tax Manual", "RPDT40300 - Commencement and transitional provisions: anti-forestalling"
- `/hmrc-internal-manuals/sharepoint-tax-manuals-test-site/stmts3061`: 2 <h1> elements: "SharePoint Tax Manuals Test Site", "STMTS3061 - STMTS3061:1"
- `/hmrc-internal-manuals/vaping-products-duty-and-vaping-duty-stamps-guidance/vpds042000`: 2 <h1> elements: "Vaping Products Duty and Vaping Duty Stamps guidance", "VPDS042000 - Vaping Products Duty and Vaping Duty Stamps: Implementation dates: From 01 October 2026"
- `/hmrc-internal-manuals/vat-civil-penalties/vcp11750`: 2 <h1> elements: "VAT Civil Penalties", "VCP11750 - Mitigation Framework: Simple examples of mitigation"
- `/hmrc-internal-manuals/vat-supply-and-consideration/vatsc03590`: 2 <h1> elements: "VAT Supply and Consideration", "VATSC03590 - Identifying a supply: Supplies of services for consideration: Solicitors investing clients’ and other money"
- `/hmrc-internal-manuals/vat-transfer-of-a-going-concern/vtogc5250`: 2 <h1> elements: "VAT Transfer of a going concern", "VTOGC5250 - Transfers and VAT Groups: Capital Goods Scheme"
- `/hmrc-internal-manuals/venture-capital-schemes-manual/vcm60340`: 2 <h1> elements: "Venture Capital Schemes Manual", "VCM60340 - Venture Capital Schemes Manual: the Social Investment Tax Relief: advance assurance requests: where HMRC will not be bound by an assurance given"
