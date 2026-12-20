import type { CrawlResult, Finding, Severity } from "./types.js";
import { PLATFORMS, platformLabel, sitePlatform, type Platform } from "./platform.js";

/**
 * Plain-English fixes for people who edit their site in a browser (Wix, Squarespace, WordPress, Shopify)
 * and will never open a terminal or a pull request. The technical recipe on each finding stays the source
 * of truth for developers; this is the same fix, said for everyone else.
 *
 * Menu names move as builders redesign. Steps name the panel and the field, and every guide carries a
 * search phrase for the platform's own help, so a renamed menu still leads somewhere useful.
 */

/** Who can usually make the fix. */
export type Who = "you" | "developer" | "platform";

export interface PlatformSteps {
  steps: string[];
  /** Overrides the guide's who for this platform (e.g. a hosted builder writes the canonical tag itself). */
  who?: Who;
  /** A help article from the platform, when there is a stable one. */
  help?: string;
}

export interface PlainGuide {
  /** The problem, in words a shop owner would use. */
  title: string;
  /** Why it matters, in one sentence. */
  why: string;
  who: Who;
  /** Steps that work anywhere: what to change, not where the menu is. */
  steps: string[];
  platforms?: Partial<Record<Platform, PlatformSteps>>;
  /** What to type into the platform's help search when a menu has moved. */
  search: string;
}

// Shared step sets. Several checks are fixed in the same panel.

const SEO_PANEL: Partial<Record<Platform, PlatformSteps>> = {
  wix: {
    steps: [
      "In the Wix Editor, open Pages & Menu (the pages icon on the left).",
      "Hover over the page, click the three dots and choose SEO basics.",
      "Fill in the Title tag and the Meta description, then publish the site.",
    ],
    who: "you",
    help: "https://support.wix.com/en/article/adding-seo-title-tags-and-meta-descriptions-to-your-pages",
  },
  squarespace: {
    steps: [
      "Open Pages, hover over the page and click the gear icon to open Page settings.",
      "Open the SEO tab and fill in the SEO title and SEO description, then save.",
      "For a blog post or product, open it, click its settings and use the SEO tab there.",
    ],
    who: "you",
  },
  wordpress: {
    steps: [
      "Edit the page or post in WordPress.",
      "Find your SEO plugin's box under the editor or in the sidebar ({seoPlugin}). Fill in the SEO title and meta description, then click Update.",
      "No SEO plugin yet? Go to Plugins > Add New, install Yoast SEO or Rank Math (both free), then come back to this page.",
    ],
    who: "you",
  },
  shopify: {
    steps: [
      "In Shopify admin, open the product, collection, page or blog post.",
      "Scroll to Search engine listing and click Edit (the pencil).",
      "Fill in the Page title and Meta description, then Save.",
      "For the home page, go to Online Store > Preferences and fill in the title and meta description there.",
    ],
    who: "you",
    help: "https://help.shopify.com/en/manual/promoting-marketing/seo/adding-keywords",
  },
  webflow: {
    steps: ["In the Designer, open Pages, click the gear next to the page and fill in the Title tag and Meta description under SEO settings, then publish."],
    who: "you",
  },
  godaddy: {
    steps: ["Open the page in the editor, go to its settings and find the SEO or search engine section. Fill in the title and description, then publish."],
    who: "you",
  },
};

const ALT_TEXT: Partial<Record<Platform, PlatformSteps>> = {
  wix: {
    steps: ["In the Editor, click the image, then the Settings icon (the gear).", 'Fill in "What\'s in the image? Tell Google" with a short description, then publish.'],
    who: "you",
  },
  squarespace: {
    steps: ["Edit the page and click the image block, then the pencil to edit it.", "Fill in the alt text field (for gallery and product images it is in the image's own settings), then save."],
    who: "you",
  },
  wordpress: {
    steps: ["Go to Media > Library and click the image.", "Fill in Alternative Text. If the image is already on a page, select the image block there and fill in its Alternative Text too, then Update."],
    who: "you",
  },
  shopify: {
    steps: ["Open the product and click the image in its Media section.", "Click Add alt text, write a short description and Save."],
    who: "you",
    help: "https://help.shopify.com/en/manual/products/product-media/add-alt-text",
  },
  webflow: { steps: ["Open the Assets panel, click the gear on the image and fill in Alt text. On a placed image, check its settings use that alt text."], who: "you" },
};

const REDIRECT: Partial<Record<Platform, PlatformSteps>> = {
  wix: {
    steps: ["In your Wix dashboard, search for URL Redirect Manager (it is in the SEO tools).", "Add a 301 redirect from the old address to the page that replaces it, then save."],
    who: "you",
    help: "https://support.wix.com/en/article/setting-up-a-301-redirect-for-a-page-on-your-site",
  },
  squarespace: {
    steps: ["Go to Settings > Developer tools > URL mappings (on older sites: Settings > Advanced > URL mappings).", "Add one line per redirect, for example: /old-page -> /new-page 301, then save."],
    who: "you",
  },
  wordpress: {
    steps: ["Go to Plugins > Add New and install the free Redirection plugin.", "Open Tools > Redirection, put the old address in Source URL and the new one in Target URL, then Add Redirect."],
    who: "you",
  },
  shopify: {
    steps: ["In Shopify admin, open URL redirects (under Content > Menus, or Online Store > Navigation on older admins).", "Create a redirect from the old address to the new one and save."],
    who: "you",
    help: "https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect",
  },
  webflow: { steps: ["Go to Site settings > Publishing > 301 redirects, add the old path and the new one, then publish."], who: "you" },
};

const PLATFORM_OWNED = (p: Platform): PlatformSteps => ({
  steps: [
    `${platformLabel(p)} writes this part of the site itself, so there is no setting for it in the editor.`,
    `Copy the message below and send it to ${platformLabel(p)} support, or to whoever built the site.`,
  ],
  who: "platform",
});

const HOSTED_OWNED: Partial<Record<Platform, PlatformSteps>> = {
  wix: PLATFORM_OWNED("wix"),
  squarespace: PLATFORM_OWNED("squarespace"),
  shopify: { ...PLATFORM_OWNED("shopify"), steps: ["This usually comes from your Shopify theme.", "Copy the message below and send it to your theme's developer or a Shopify Partner, or ask Shopify support."], who: "developer" },
  webflow: PLATFORM_OWNED("webflow"),
  godaddy: PLATFORM_OWNED("godaddy"),
  wordpress: { steps: ["This usually comes from your theme or a plugin.", "Copy the message below and send it to whoever built or looks after the site, or to the theme's support."], who: "developer" },
};

const SITEMAP_HOSTED: Partial<Record<Platform, PlatformSteps>> = {
  wix: {
    steps: [
      "Wix makes your sitemap for you at /sitemap.xml once the site is published.",
      "Check the site is published and that search engines are allowed: in the dashboard, search for SEO settings and make sure indexing is switched on.",
      "Then add your site to Google Search Console and submit /sitemap.xml there.",
    ],
    who: "you",
  },
  squarespace: {
    steps: [
      "Squarespace makes your sitemap for you at /sitemap.xml.",
      "Check the site is public, not password protected or in trial, under Settings > Site availability.",
      "Then add your site to Google Search Console and submit /sitemap.xml there.",
    ],
    who: "you",
  },
  wordpress: {
    steps: [
      "WordPress makes a sitemap at /wp-sitemap.xml, and Yoast SEO or Rank Math make one at /sitemap_index.xml.",
      "Go to Settings > Reading and make sure Discourage search engines from indexing this site is NOT ticked.",
      "Then add your site to Google Search Console and submit the sitemap address there.",
    ],
    who: "you",
  },
  shopify: {
    steps: ["Shopify makes your sitemap for you at /sitemap.xml.", "Check your store is not password protected (Online Store > Preferences), then submit /sitemap.xml in Google Search Console."],
    who: "you",
  },
};

const LANGUAGE: Partial<Record<Platform, PlatformSteps>> = {
  wix: { steps: ["In your Wix dashboard, open Settings, then Language and region, and set the site language. Publish again."], who: "you" },
  squarespace: { steps: ["Go to Settings > Language and region and set the site language, then save."], who: "you" },
  wordpress: { steps: ["Go to Settings > General and set Site Language, then Save Changes. If it is already right, your theme is missing the language tag: ask the theme's support."], who: "you" },
  shopify: { steps: ["Go to Settings > Languages and check the default language. If it is right, the theme is missing the language tag: ask the theme's developer."], who: "you" },
};

const NOINDEX: Partial<Record<Platform, PlatformSteps>> = {
  wix: { steps: ["Open the page's SEO basics (Pages & Menu > three dots > SEO basics).", 'Turn "Let search engines index this page" on if the page should be found, or leave it off and the sitemap will follow.'], who: "you" },
  squarespace: { steps: ["Open the page's Page settings > SEO.", 'Untick "Hide page from search results" if the page should be found.'], who: "you" },
  wordpress: {
    steps: [
      "Edit the page and open your SEO plugin's Advanced section.",
      'Set "Allow search engines to show this page in search results" to Yes if it should be found. Also check Settings > Reading for the site-wide setting.',
    ],
    who: "you",
  },
};

const SOCIAL: Partial<Record<Platform, PlatformSteps>> = {
  wix: { steps: ["Open the page's SEO basics, then the Social share tab, and upload an image (1200 by 630 pixels works well). Publish."], who: "you" },
  squarespace: { steps: ["Open Page settings > Social image and upload one. For the whole site: Settings > Marketing > SEO, or the site's social sharing image setting."], who: "you" },
  wordpress: { steps: ["Edit the page, open your SEO plugin's Social tab and add an image and title. In Yoast SEO you can set a default under Settings > Site basics."], who: "you" },
  shopify: { steps: ["Go to Online Store > Preferences and add a Social sharing image. Products use their first image automatically."], who: "you" },
};

const HEADING: Partial<Record<Platform, PlatformSteps>> = {
  wix: { steps: ["Click the page's main heading, open the text settings and set it to Heading 1. Use Heading 1 once per page and Heading 2 for the rest."], who: "you" },
  squarespace: { steps: ["Edit the text block, select the main heading and choose Heading 1 from the format menu. Change any other Heading 1s to Heading 2."], who: "you" },
  wordpress: { steps: ["In the block editor, select the main heading block and set its level to H1 (many themes already use the page title as H1, so other headings should be H2)."], who: "you" },
  shopify: { steps: ["In the theme editor (Online Store > Themes > Customise), check the page's main heading. Themes set this; if it is wrong, ask the theme's developer."], who: "developer" },
};

const BUSINESS: Partial<Record<Platform, PlatformSteps>> = {
  wix: { steps: ["In your dashboard, fill in Settings > Business info (name, logo, address, phone).", "In the home page's SEO settings, open Advanced SEO > Structured data markup to check or add your business details."], who: "you" },
  squarespace: { steps: ["Fill in Settings > Business information (name, address, phone, hours) and connect your social accounts. Squarespace uses these for search results."], who: "you" },
  wordpress: { steps: ["In Yoast SEO go to Settings > Site representation (Rank Math: Titles & Meta > Local SEO) and choose Organisation. Add your business name, logo and social profiles, then save."], who: "you" },
  shopify: { steps: ["Most themes add your store details. Fill in Settings > Store details and your social links in the theme editor; if the check still fails, ask the theme's developer or use a structured data app."], who: "you" },
};

const ROBOTS_AI: Partial<Record<Platform, PlatformSteps>> = {
  wix: { steps: ["In your dashboard, search for robots.txt editor (in the SEO tools). Remove the lines that block GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot or Claude-SearchBot, then save."], who: "you" },
  squarespace: { steps: ["Go to Settings > Crawlers and switch off the option that blocks AI crawlers, or leave it on if you do not want to appear in AI answers."], who: "you" },
  wordpress: { steps: ["In Yoast SEO go to Tools > File editor (Rank Math: General Settings > Edit robots.txt) and remove the lines blocking the AI search agents. Check security plugins and Cloudflare too."], who: "you" },
  shopify: { steps: ["Shopify's robots.txt lives in the theme file robots.txt.liquid (Online Store > Themes > Edit code). If you are not comfortable editing code, send the message below to a developer."], who: "developer" },
};

const EDGE: Partial<Record<Platform, PlatformSteps>> = {
  wordpress: { steps: ["Check your security plugin (Wordfence, for example) and your host's firewall for bot blocking.", "If the site uses Cloudflare: Security > Bots, and check whether AI crawlers are blocked."], who: "you" },
};

const GUIDES: Record<string, PlainGuide> = {
  "http.origin-redirect": {
    title: "Your site address does not settle on one version",
    why: "Visitors and Google can land on http, https, www and non-www copies; each extra hop wastes time and splits trust between copies.",
    who: "developer",
    steps: ["Decide on one address (for example https://www.yoursite.com).", "Make every other version (http, with or without www) go straight to it in one step."],
    platforms: {
      wix: { steps: ["In your Wix dashboard open Domains, and make sure your main domain is set as the primary one. Wix redirects the rest."], who: "you" },
      squarespace: { steps: ["Go to Settings > Domains, choose your main domain and set it as primary. Make sure SSL is set to Secure (HTTPS)."], who: "you" },
      shopify: { steps: ["Go to Settings > Domains, set your main domain as primary and turn on redirecting all traffic to it."], who: "you" },
      wordpress: { steps: ["Go to Settings > General and check both addresses use the same https address. Then ask your host to redirect http and the other www version to it."], who: "developer" },
    },
    search: "primary domain redirect https",
  },
  "http.not-200": {
    title: "Some pages do not load",
    why: "Pages that return an error lose their place in Google, and visitors hit a dead end.",
    who: "you",
    steps: ["Open each address listed below.", "If the page should exist, republish or restore it.", "If it is gone for good, redirect the old address to the closest page and remove links to it."],
    platforms: REDIRECT,
    search: "301 redirect",
  },
  "http.redirect-chain": {
    title: "Some addresses bounce through several redirects",
    why: "Each extra hop slows visitors down and Google may stop following before it reaches the page.",
    who: "you",
    steps: ["For each address listed, change the redirect so it goes straight to the final page in one step.", "Update links on your site to point at the final address."],
    platforms: REDIRECT,
    search: "edit 301 redirect",
  },
  "http.mixed-host": {
    title: "Your site links to itself under two different addresses",
    why: "Google sees the www and non-www (or http and https) versions as different sites, which splits trust between them.",
    who: "you",
    steps: ["Edit the links listed so they use your main address.", "Check menus, footers and buttons: they are the usual cause."],
    search: "change site domain links",
  },
  "title.missing": {
    title: "Pages have no title for Google",
    why: "The title is the blue link in Google results; without one Google makes one up, often badly.",
    who: "you",
    steps: ["For each page listed, write a title of about 50 to 60 characters: what the page is, then your business name. For example: Emergency plumber in Leeds | Smith Plumbing."],
    platforms: SEO_PANEL,
    search: "SEO title",
  },
  "title.duplicate": {
    title: "Several pages share the same title",
    why: "Google cannot tell the pages apart, so it may show the wrong one or neither.",
    who: "you",
    steps: ["Give each page listed its own title that says what is different about it."],
    platforms: SEO_PANEL,
    search: "SEO title",
  },
  "title.length": {
    title: "Some titles are too long or too short",
    why: "Google cuts off long titles after about 60 characters and rewrites very short ones.",
    who: "you",
    steps: ["Rewrite each title listed to about 50 to 60 characters, with the most important words first."],
    platforms: SEO_PANEL,
    search: "SEO title",
  },
  "title.generic": {
    title: "Some titles are placeholders like Home or Untitled",
    why: "A title like Home tells searchers nothing, so fewer people click.",
    who: "you",
    steps: ["Replace each title listed with one that says what you offer and where. For example: Wedding photographer in York | Jane Doe Photography."],
    platforms: SEO_PANEL,
    search: "SEO title",
  },
  "meta.description.missing": {
    title: "Pages have no description for Google",
    why: "The description is the grey text under your link in Google; a good one gets more clicks.",
    who: "you",
    steps: ["For each page listed, write one or two sentences (about 120 to 155 characters) that say what the page offers and why someone should click."],
    platforms: SEO_PANEL,
    search: "SEO description",
  },
  "meta.description.duplicate": {
    title: "Several pages share the same description",
    why: "Copies look like the same page to Google and to people choosing what to click.",
    who: "you",
    steps: ["Write a different description for each page listed."],
    platforms: SEO_PANEL,
    search: "SEO description",
  },
  "meta.description.length": {
    title: "Some descriptions are too long or too short",
    why: "Google cuts long ones off mid-sentence and often ignores very short ones.",
    who: "you",
    steps: ["Rewrite each description listed to about 120 to 155 characters."],
    platforms: SEO_PANEL,
    search: "SEO description",
  },
  "h1.missing": {
    title: "Pages have no main heading",
    why: "The main heading (H1) tells Google and screen readers what the page is about.",
    who: "you",
    steps: ["Give each page listed one main heading, styled as Heading 1, that says what the page is about."],
    platforms: HEADING,
    search: "heading 1 H1",
  },
  "h1.multiple": {
    title: "Pages have more than one main heading",
    why: "Several Heading 1s blur what the page is about.",
    who: "you",
    steps: ["Keep one Heading 1 per page and change the others to Heading 2."],
    platforms: HEADING,
    search: "heading 1 H1",
  },
  "canonical.missing": {
    title: "Pages do not say which address is the real one",
    why: "If the same page can be reached at several addresses, Google has to guess which one to show.",
    who: "developer",
    steps: ['Ask whoever built the site to add a canonical tag to each page that points at its own address (<link rel="canonical" href="...">).', "If this was marked low, there are no duplicate addresses yet, so it can wait."],
    platforms: {
      ...HOSTED_OWNED,
      wordpress: { steps: ["Install Yoast SEO or Rank Math (free). Both add canonical tags to every page automatically."], who: "you" },
    },
    search: "canonical URL",
  },
  "canonical.relative": {
    title: "Pages point to their real address in a short form",
    why: "Google expects the full address here; a short one can be misread.",
    who: "developer",
    steps: ["Ask whoever built the site to write the canonical tag as a full address starting with https://."],
    platforms: HOSTED_OWNED,
    search: "canonical URL",
  },
  "canonical.mismatch": {
    title: "Pages point Google at a different or broken address",
    why: "Google may drop the page from results in favour of an address that is wrong or does not load.",
    who: "developer",
    steps: ["For each page listed, decide which address is the real one.", "Make that address load and point to itself; make the other copy redirect to it.", "Ask whoever built the site if you are unsure: this one needs a decision."],
    platforms: {
      ...HOSTED_OWNED,
      wordpress: { steps: ["Edit the page and open your SEO plugin's Advanced section. Clear the Canonical URL box unless you really want Google to show another page instead, then Update."], who: "you" },
    },
    search: "canonical URL",
  },
  "robots.noindex-in-sitemap": {
    title: "Pages are hidden from Google but listed in your sitemap",
    why: "You are telling Google two opposite things, so it trusts your sitemap less.",
    who: "you",
    steps: ["For each page listed: if it should be found in Google, switch off the hide-from-search setting. If it should stay hidden, it should not be in the sitemap (most builders remove it once it is hidden)."],
    platforms: NOINDEX,
    search: "hide page from search engines",
  },
  "robots.blocked-in-sitemap": {
    title: "Your robots.txt blocks pages that your sitemap lists",
    why: "Google cannot read pages that robots.txt blocks, so listing them wastes its time.",
    who: "developer",
    steps: ["Decide whether those pages should be in Google.", "If yes, remove the blocking line from robots.txt. If no, take them out of the sitemap."],
    platforms: { wix: ROBOTS_AI.wix!, wordpress: ROBOTS_AI.wordpress!, squarespace: PLATFORM_OWNED("squarespace"), shopify: ROBOTS_AI.shopify! },
    search: "robots.txt",
  },
  "robots.no-sitemap-directive": {
    title: "Your robots.txt does not mention your sitemap",
    why: "It is the first place search engines and AI crawlers look for your list of pages.",
    who: "developer",
    steps: ["Add a line like Sitemap: https://yoursite.com/sitemap.xml to robots.txt.", "Either way, submit the sitemap in Google Search Console."],
    platforms: { ...HOSTED_OWNED, wix: ROBOTS_AI.wix!, wordpress: { steps: ["Yoast SEO and Rank Math add this line for you once their sitemap is switched on. Check it is on in the plugin's settings."], who: "you" } },
    search: "robots.txt sitemap",
  },
  "robots.sitemap-404": {
    title: "Your robots.txt points to a sitemap that does not exist",
    why: "Search engines follow that line and find nothing.",
    who: "developer",
    steps: ["Correct the Sitemap line in robots.txt to the real sitemap address, or remove it."],
    platforms: HOSTED_OWNED,
    search: "robots.txt sitemap",
  },
  "sitemap.missing": {
    title: "No sitemap was found",
    why: "A sitemap is the list of your pages that helps Google find them all, especially new ones.",
    who: "you",
    steps: ["Turn on or create a sitemap at /sitemap.xml.", "Submit it in Google Search Console."],
    platforms: SITEMAP_HOSTED,
    search: "sitemap",
  },
  "sitemap.invalid": {
    title: "Your sitemap is broken",
    why: "Google cannot read a broken sitemap, so it may miss your pages.",
    who: "developer",
    steps: ["Open the sitemap address in your browser. If it shows an error, regenerate it with your platform or plugin instead of editing it by hand."],
    platforms: HOSTED_OWNED,
    search: "sitemap error",
  },
  "sitemap.no-lastmod": {
    title: "Your sitemap does not say when pages changed",
    why: "Change dates help Google decide what to recrawl first. It is a nice-to-have.",
    who: "developer",
    steps: ["If your sitemap comes from a plugin or platform, it usually adds dates itself; check its settings. Never fill in fake dates."],
    platforms: HOSTED_OWNED,
    search: "sitemap lastmod",
  },
  "sitemap.orphan": {
    title: "Some pages are missing from your sitemap",
    why: "Pages left out of the sitemap can take longer to be found.",
    who: "you",
    steps: ["Check the pages listed are not set to hidden from search engines or excluded from the sitemap in their settings.", "If the sitemap comes from a plugin, check its settings include that type of page."],
    platforms: { ...HOSTED_OWNED, wordpress: { steps: ["In Yoast SEO or Rank Math, check the content type (pages, posts, products) is set to show in search results and in the sitemap."], who: "you" } },
    search: "sitemap exclude page",
  },
  "sitemap.lastmod-format": {
    title: "The dates in your sitemap are in the wrong format",
    why: "Search engines ignore a change date they cannot read, so this signal is lost.",
    who: "developer",
    steps: ["Dates must look like 2026-12-20, or 2026-12-20T09:30:00+00:00 with a time zone.", "If a plugin or platform makes the sitemap, update it or report it to them."],
    platforms: HOSTED_OWNED,
    search: "sitemap lastmod format",
  },
  "sitemap.curly-quotes": {
    title: "Your sitemap has curly quotes that break it",
    why: "Curly quotes (“ ”) in place of straight ones (\") make the file unreadable to search engines.",
    who: "developer",
    steps: ["This happens when the sitemap was edited in a word processor. Regenerate it, or edit it in a plain text editor and replace every curly quote with a straight one."],
    platforms: HOSTED_OWNED,
    search: "sitemap",
  },
  "links.broken-internal": {
    title: "Your site links to pages that do not exist",
    why: "Broken links frustrate visitors and waste Google's visits.",
    who: "you",
    steps: ["Open each page listed, find the link and change it to the right page, or remove it.", "If many pages link to the same missing address, redirect that address to the right page instead."],
    platforms: Object.fromEntries(
      Object.entries(REDIRECT).map(([k, v]) => [k, { ...v, steps: ["Open each page listed in the editor, find the link (buttons and menus too) and point it at the right page, or remove it.", "If many pages link to the same missing address, set up a redirect instead:", ...v.steps] }]),
    ),
    search: "edit link",
  },
  "links.redirected-internal": {
    title: "Some of your links go through a redirect",
    why: "Each redirect slows the click down a little. Low priority.",
    who: "you",
    steps: ["Edit the links listed so they point straight at the final address."],
    search: "edit link",
  },
  "schema.invalid-json": {
    title: "Some of the hidden business details on your pages are broken",
    why: "Google cannot read the structured data that powers rich results such as stars, prices and business details.",
    who: "developer",
    steps: ["If you pasted structured data code into the site, remove it or fix it with Google's Rich Results Test.", "If a plugin or app adds it, update it or report it to its makers."],
    platforms: HOSTED_OWNED,
    search: "structured data",
  },
  "schema.missing-context": {
    title: "Some of the hidden business details on your pages are incomplete",
    why: "Google ignores structured data without its schema.org label.",
    who: "developer",
    steps: ['Add "@context": "https://schema.org" to each structured data block, or remove blocks you do not need.'],
    platforms: HOSTED_OWNED,
    search: "structured data",
  },
  "schema.home-missing-org": {
    title: "Your home page does not tell Google who you are",
    why: "Business details (name, logo, contact) help Google and AI assistants show the right information about you.",
    who: "you",
    steps: ["Fill in your business name, logo, address, phone and social profiles in your platform or SEO plugin's business settings."],
    platforms: BUSINESS,
    search: "business information structured data",
  },
  "schema.org-no-sameas": {
    title: "Your business details do not link to your social profiles",
    why: "Linking your profiles (Facebook, Instagram, Google Business Profile) helps Google and AI assistants know they are you.",
    who: "you",
    steps: ["Add your social profiles in your platform or SEO plugin's business settings."],
    platforms: BUSINESS,
    search: "social profiles",
  },
  "schema.article-incomplete": {
    title: "Blog posts are missing author or date details",
    why: "Google shows dates and authors in results and AI assistants prefer content with a clear author.",
    who: "you",
    steps: ["Make sure each post shows an author and a published date. On most platforms this is a blog setting or theme option."],
    platforms: { wordpress: { steps: ["Check your theme shows author and date, and in Yoast SEO make sure posts are set as articles (Settings > Content types > Posts)."], who: "you" } },
    search: "blog post author date",
  },
  "og.missing": {
    title: "Pages have no preview for social media",
    why: "When someone shares your page on Facebook, WhatsApp or LinkedIn, it shows without a picture or proper title.",
    who: "you",
    steps: ["Add a social sharing image and title for each page listed, or a site-wide default."],
    platforms: SOCIAL,
    search: "social share image",
  },
  "og.image-unreachable": {
    title: "Your social sharing image does not load",
    why: "Shares of your page show a broken or empty image.",
    who: "you",
    steps: ["Upload the social sharing image again and save."],
    platforms: SOCIAL,
    search: "social share image",
  },
  "html.lang-missing": {
    title: "Your pages do not say which language they are in",
    why: "Google and screen readers use it to serve the right audience and pronounce the words correctly.",
    who: "you",
    steps: ["Set your site language in the site settings. If it is set and this still shows, the theme is missing it: ask whoever built the site."],
    platforms: LANGUAGE,
    search: "site language",
  },
  "html.viewport-missing": {
    title: "Pages are not set up for phones",
    why: "Google ranks the mobile version of your site, and without this pages look tiny on phones.",
    who: "developer",
    steps: ['Ask whoever built the site to add <meta name="viewport" content="width=device-width, initial-scale=1"> to every page.'],
    platforms: HOSTED_OWNED,
    search: "mobile friendly",
  },
  "html.thin-server-html": {
    title: "Pages show almost nothing until scripts run",
    why: "AI crawlers and some search engines read the page before scripts run, so they see an empty page.",
    who: "developer",
    steps: ["Ask whoever built the site to render the main text on the server (server-side rendering or a static build)."],
    platforms: HOSTED_OWNED,
    search: "server side rendering SEO",
  },
  "images.alt-missing": {
    title: "Images have no description",
    why: "Google Images and screen readers rely on alt text to know what a picture shows.",
    who: "you",
    steps: ["For each image, write a short description of what it shows, for example: Newly fitted oak kitchen in Harrogate. Leave purely decorative images empty."],
    platforms: ALT_TEXT,
    search: "image alt text",
  },
  "images.dimensions-missing": {
    title: "Images make the page jump while it loads",
    why: "Images without a set size push the text around as they load, which Google measures and counts against you.",
    who: "developer",
    steps: ["Ask whoever built the site to add width and height to images, or set the image area's size in the theme."],
    platforms: HOSTED_OWNED,
    search: "image layout shift",
  },
  "hreflang.invalid-code": {
    title: "Your language versions use a wrong language code",
    why: "Google ignores a language label it does not recognise, so people may get the wrong language.",
    who: "developer",
    steps: ['Use codes like en, en-GB or fr-FR. "en-UK" is a common mistake: the United Kingdom is GB.'],
    platforms: { ...HOSTED_OWNED, wordpress: { steps: ["Check the language settings in your translation plugin (WPML, Polylang, TranslatePress) and use en-GB rather than en-UK."], who: "you" } },
    search: "multilingual language code",
  },
  "hreflang.no-self": {
    title: "Your language versions do not list themselves",
    why: "Each language version must list itself as well as the others, or Google may ignore the whole set.",
    who: "developer",
    steps: ["Ask whoever built the site to include each page's own address in its list of language versions. A translation plugin or the platform's multilingual feature does this for you."],
    platforms: HOSTED_OWNED,
    search: "multilingual hreflang",
  },
  "hreflang.not-reciprocal": {
    title: "Your language versions do not point back to each other",
    why: "Google ignores one-way language links, so visitors can get the wrong language.",
    who: "developer",
    steps: ["Every language version must list every other version, in both directions. Fix it in the translation plugin or template, not page by page."],
    platforms: HOSTED_OWNED,
    search: "multilingual hreflang",
  },
  "hreflang.target-not-200": {
    title: "Some language versions point to pages that do not load",
    why: "Google drops language links that lead nowhere.",
    who: "developer",
    steps: ["Remove language versions that no longer exist, or republish the missing pages."],
    platforms: HOSTED_OWNED,
    search: "multilingual",
  },
  "ai.bots-blocked": {
    title: "AI search assistants are blocked from your site",
    why: "ChatGPT search, Claude and Perplexity cannot read your pages, so they cannot recommend you.",
    who: "you",
    steps: ["Remove the robots.txt lines that block the AI search agents (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot). You can still block the training crawlers if you prefer."],
    platforms: ROBOTS_AI,
    search: "robots.txt AI crawlers",
  },
  "ai.bots-blocked-at-edge": {
    title: "Your host or firewall turns AI search assistants away",
    why: "Your robots.txt may allow them, but the server refuses them, so AI answers cannot cite you.",
    who: "developer",
    steps: ["Check bot protection settings at your host or CDN. On Cloudflare look under Security > Bots for AI crawler blocking, and allow the search agents if you want to appear in AI answers."],
    platforms: { ...EDGE },
    search: "bot protection AI crawlers",
  },
  "ai.training-bots-blocked": {
    title: "AI training crawlers are blocked (a choice, not a fault)",
    why: "This only stops your content being used to train AI models. It does not stop AI search citing you.",
    who: "you",
    steps: ["No action needed if this is what you want. If you would rather allow training, remove the GPTBot, ClaudeBot or Google-Extended lines from robots.txt."],
    platforms: ROBOTS_AI,
    search: "robots.txt AI crawlers",
  },
  "ai.pages-blocked-for-ai": {
    title: "Some pages are blocked for AI search assistants",
    why: "AI answers cannot use the pages your robots.txt hides from them.",
    who: "you",
    steps: ["Check the blocked pages listed. If they should be found, remove the robots.txt lines that block them for the AI agents."],
    platforms: ROBOTS_AI,
    search: "robots.txt AI crawlers",
  },
  "ai.snippet-blocked": {
    title: "Pages tell Google and AI not to quote them",
    why: "A nosnippet setting stops Google showing a description and stops AI Overviews quoting the page.",
    who: "developer",
    steps: ["Remove nosnippet (or max-snippet:0) from the pages listed, unless you added it on purpose."],
    platforms: { ...HOSTED_OWNED, wordpress: { steps: ["In your SEO plugin's Advanced settings for the page, remove No Snippet, then Update."], who: "you" } },
    search: "nosnippet",
  },
  "ai.content-unstructured": {
    title: "Long pages have no subheadings",
    why: "AI assistants quote pages in sections; a wall of text is harder to cite.",
    who: "you",
    steps: ["Break each long page listed into sections with Heading 2 subheadings, ideally phrased as the questions customers ask."],
    platforms: HEADING,
    search: "headings",
  },
  "ai.llms-txt-missing": {
    title: "No llms.txt file (optional)",
    why: "llms.txt is a new, optional summary of your site for AI assistants. Nice to have, not required.",
    who: "developer",
    steps: ["If your platform lets you add a file at /llms.txt, add a short summary of your business and links to your key pages. If it does not, skip this one."],
    platforms: {
      wordpress: { steps: ["Recent versions of Yoast SEO and some other plugins can create llms.txt for you; look for it in the plugin's settings."], who: "you" },
      wix: { steps: ["Skip this unless Wix offers an llms.txt setting in your SEO tools; it is optional."], who: "platform" },
      squarespace: { steps: ["Squarespace does not let you upload files to the root of your site, so skip this one; it is optional."], who: "platform" },
      shopify: { steps: ["Optional. A developer or an llms.txt app can add it; skip it if neither is to hand."], who: "developer" },
    },
    search: "llms.txt",
  },
  "ai.llms-txt-thin": {
    title: "Your llms.txt file is nearly empty",
    why: "AI assistants get little from it as it stands.",
    who: "developer",
    steps: ["Add a heading with your business name, one line saying what you do, and links to your most important pages."],
    search: "llms.txt",
  },
};

export function plainGuide(id: string): PlainGuide | undefined {
  return GUIDES[id];
}

export function plainGuideIds(): string[] {
  return Object.keys(GUIDES);
}

export const PRIORITY: Record<Severity, string> = { critical: "Fix now", high: "Important", medium: "Worth fixing", low: "Nice to have" };
export const WHO_LABEL: Record<Who, string> = {
  you: "You can do this yourself",
  developer: "Ask your web designer or developer",
  platform: "Your platform controls this",
};

export interface PlainFix {
  id: string;
  severity: Severity;
  priority: string;
  title: string;
  why: string;
  who: Who;
  steps: string[];
  help?: string;
  helpSearch: string;
  pages: string[];
  count: number;
  evidence: string;
  /** Ready to paste into an email to a developer or the platform's support. */
  message: string;
}

const SEV_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

function helpSearchUrl(p: Platform | null, phrase: string): string {
  const q = encodeURIComponent(phrase);
  switch (p) {
    case "wix":
      return `https://support.wix.com/en/search?term=${q}`;
    case "squarespace":
      return `https://support.squarespace.com/hc/en-us/search?query=${q}`;
    case "shopify":
      return `https://help.shopify.com/en/search?q=${q}`;
    case "webflow":
      return `https://help.webflow.com/hc/en-us/search?query=${q}`;
    case "wordpress":
      return `https://wordpress.org/search/${q}/`;
    default:
      return `https://www.google.com/search?q=${q}`;
  }
}

/** Fill {seoPlugin} and friends. */
function fill(s: string, vars: Record<string, string>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}

/** One plain fix per check that fired, worst first, with steps for the site's platform. */
export function plainFixes(findings: Finding[], opts: { platform?: Platform | null; seoPlugin?: string | null; origin: string }): PlainFix[] {
  const byId = new Map<string, Finding[]>();
  for (const f of findings) byId.set(f.id, [...(byId.get(f.id) ?? []), f]);
  const p = opts.platform && opts.platform !== "other" ? opts.platform : null;
  const vars = { seoPlugin: opts.seoPlugin ?? "Yoast SEO, Rank Math or All in One SEO", platform: platformLabel(p) };
  const out: PlainFix[] = [];
  for (const [id, fs] of byId) {
    const g = GUIDES[id];
    const sev = fs.reduce<Severity>((s, f) => (SEV_RANK[f.severity] < SEV_RANK[s] ? f.severity : s), fs[0].severity);
    const ps = p ? g?.platforms?.[p] : undefined;
    const pages = [...new Set(fs.map((f) => f.url))];
    const title = g?.title ?? id;
    const steps = (ps?.steps ?? g?.steps ?? [fs[0].fix.recipe]).map((s) => fill(s, vars));
    const evidence = fs[0].evidence;
    out.push({
      id,
      severity: sev,
      priority: PRIORITY[sev],
      title,
      why: g?.why ?? "",
      who: ps?.who ?? g?.who ?? "developer",
      steps,
      ...(ps?.help ? { help: ps.help } : {}),
      helpSearch: helpSearchUrl(p, `${g?.search ?? id}`),
      pages,
      count: pages.length,
      evidence,
      message: supportMessage({ origin: opts.origin, title, id, evidence, recipe: fs[0].fix.recipe, pages }),
    });
  }
  return out.sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity] || b.count - a.count || a.id.localeCompare(b.id));
}

/** A short, polite message the owner can send to a developer, designer or the platform's support. */
export function supportMessage(x: { origin: string; title: string; id: string; evidence: string; recipe: string; pages: string[] }): string {
  const host = (() => {
    try {
      return new URL(x.origin).hostname;
    } catch {
      return x.origin;
    }
  })();
  const shown = x.pages.slice(0, 5);
  return [
    "Hello,",
    "",
    `A free SEO check of ${host} (ShipSEO) found a problem I cannot fix from my editor: ${x.title.charAt(0).toLowerCase()}${x.title.slice(1)}.`,
    "",
    `What it found: ${x.evidence}`,
    `Affected: ${x.pages.length === 1 ? shown[0] : `${x.pages.length} pages, including:\n${shown.map((u) => `- ${u}`).join("\n")}`}`,
    `Suggested fix: ${x.recipe}`,
    `Check id: ${x.id}`,
    "",
    "Could you take a look, or tell me if there is a setting I can change myself?",
    "",
    "Thank you",
  ].join("\n");
}

/** The fixes as a checklist anyone can follow: written to fixes.md by the CLI and offered as a download by the web checker. */
export function renderPlainFixes(result: CrawlResult, opts: { platform?: Platform | null } = {}): string {
  const detected = sitePlatform(result.context);
  const platform = opts.platform ?? detected.platform;
  const fixes = plainFixes(result.findings, { platform, seoPlugin: detected.seoPlugin, origin: result.context.origin });
  const host = new URL(result.context.origin).hostname;
  const L: string[] = [];
  L.push(`# Your SEO to-do list for ${host}`);
  L.push("");
  L.push(
    platform && platform !== "other"
      ? `Your site looks like it is built with **${platformLabel(platform)}**${opts.platform ? "" : " (detected automatically)"}, so the steps below are for ${platformLabel(platform)}.${opts.platform ? "" : " Wrong? Run again with --platform wix, squarespace, wordpress, shopify, webflow, godaddy or other."}`
      : "We could not tell which website builder your site uses, so the steps are general. If you use one, run again with --platform wix, squarespace, wordpress, shopify, webflow or godaddy.",
  );
  L.push("");
  if (!fixes.length) {
    L.push("Nothing to fix. Well done.");
    return L.join("\n") + "\n";
  }
  L.push(`${fixes.length} thing${fixes.length === 1 ? "" : "s"} to fix, most important first. Tick them off as you go, then check the site again to confirm each one.`);
  L.push("");
  const order: Who[] = ["you", "developer", "platform"];
  for (const who of order) {
    const group = fixes.filter((f) => f.who === who);
    if (!group.length) continue;
    L.push(`## ${WHO_LABEL[who]}`);
    L.push("");
    for (const f of group) {
      L.push(`### [ ] ${f.title}`);
      L.push("");
      L.push(`**${f.priority}.** ${f.why}${f.count > 1 ? ` Affects ${f.count} pages.` : ""}`);
      L.push("");
      f.steps.forEach((s, i) => L.push(`${i + 1}. ${s}`));
      L.push("");
      const shown = f.pages.slice(0, 10);
      L.push(`Where: ${shown.join(", ")}${f.pages.length > shown.length ? ` and ${f.pages.length - shown.length} more` : ""}`);
      L.push("");
      L.push(`Help: ${f.help ?? f.helpSearch}`);
      L.push("");
      if (who !== "you") {
        L.push("<details><summary>Message to copy and send</summary>");
        L.push("");
        L.push("```text");
        L.push(f.message);
        L.push("```");
        L.push("");
        L.push("</details>");
        L.push("");
      }
    }
  }
  L.push("---");
  L.push("");
  L.push(`Made with ShipSEO ${result.shipseo}, free and open source: https://nate-dawg-519.github.io/shipseo/`);
  return L.join("\n") + "\n";
}

/** Everything the web checker needs to render plain fixes in the browser, with no server round trip. */
export function fixGuidesAsset(): { platforms: typeof PLATFORMS; priority: typeof PRIORITY; who: typeof WHO_LABEL; guides: Record<string, PlainGuide> } {
  return { platforms: PLATFORMS, priority: PRIORITY, who: WHO_LABEL, guides: GUIDES };
}
