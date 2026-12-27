// The paste-a-URL checker. Talks to the ShipSEO web checker API (web/server.ts) and renders its report.
// No dependencies and no tracking. Every piece of text from the report is set with textContent, never as HTML.
(function () {
  var meta = function (name) { var m = document.querySelector('meta[name="' + name + '"]'); return m ? m.content.trim() : ""; };
  var params = new URLSearchParams(location.search);
  var api = meta("shipseo-api").replace(/\/$/, "");
  // For local testing only: http://localhost/.../check/?api=http://localhost:8080
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && params.get("api")) api = params.get("api").replace(/\/$/, "");
  var sitekey = meta("shipseo-turnstile-sitekey");

  var $ = function (id) { return document.getElementById(id); };
  var form = $("checkform"), input = $("url"), go = $("go");
  if (params.get("url")) input.value = params.get("url");

  if (!api) {
    $("offline").hidden = false;
    input.disabled = true;
    go.disabled = true;
    $("formnote").textContent = "Coming soon. Until then, run the same check yourself with the command below.";
    return;
  }

  // Cloudflare Turnstile, when a site key is set. Tokens are single use, so the widget resets after each check.
  var token = "", widget = null;
  if (sitekey) {
    window.onShipseoTurnstile = function () {
      widget = window.turnstile.render("#turnstile", {
        sitekey: sitekey,
        callback: function (t) { token = t; },
        "expired-callback": function () { token = ""; },
        "error-callback": function () { token = ""; },
      });
    };
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onShipseoTurnstile";
    s.async = true;
    document.head.appendChild(s);
  }

  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  var plural = function (n, one, many) { return n + " " + (n === 1 ? one : many || one + "s"); };
  var short = function (url, origin) { return url.indexOf(origin) === 0 ? url.slice(origin.length) || "/" : url; };
  var ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

  var showError = function (msg) {
    $("errtext").textContent = msg;
    $("error").hidden = false;
  };
  var log = function (msg) {
    var list = $("plog");
    list.appendChild(el("li", null, msg));
    while (list.children.length > 40) list.removeChild(list.firstChild);
  };

  var lastReport = null;
  $("download").addEventListener("click", function () {
    if (!lastReport) return;
    var blob = new Blob([JSON.stringify(lastReport, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "shipseo-" + new URL(lastReport.origin).hostname + ".json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  // Why each finding matters, in reading order (src/causes.ts, shipped in fix-guides.json): what stops indexing first.
  var CAUSE_ORDER = { blocks: 0, signals: 1, appearance: 2, polish: 3 };
  var CAUSE_NAMES = { blocks: "Stops indexing", signals: "Mixed signals", appearance: "How you show up", polish: "Housekeeping" };
  var causeOf = function (id) {
    if (guides && guides.causes && guides.causes[id]) return guides.causes[id];
    if (/^(canonical|hreflang|sitemap|http|links)\./.test(id)) return "signals";
    if (/^robots\./.test(id)) return "blocks";
    if (/^images\./.test(id)) return "polish";
    return "appearance";
  };
  var group = function (findings) {
    var byId = {};
    findings.forEach(function (f) { (byId[f.id] = byId[f.id] || []).push(f); });
    return Object.keys(byId)
      .map(function (id) { return byId[id]; })
      .sort(function (a, b) {
        return CAUSE_ORDER[causeOf(a[0].id)] - CAUSE_ORDER[causeOf(b[0].id)] || ORDER[a[0].severity] - ORDER[b[0].severity] || b.length - a.length;
      });
  };

  // Plain-English, per-platform fix steps (src/plain.ts, built into fix-guides.json). Fetched once, in the background.
  var guides = null, guideWait = [];
  fetch("../assets/fix-guides.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (g) {
    guides = g; guideWait.forEach(function (fn) { fn(); }); guideWait = [];
  }, function () { guideWait.forEach(function (fn) { fn(); }); guideWait = []; });
  var withGuides = function (fn) { if (guides) fn(); else guideWait.push(fn); };
  var PRIORITY = { critical: "Fix now", high: "Important", medium: "Worth fixing", low: "Nice to have" };
  var WHO = { you: "You can do this yourself", developer: "Ask your web designer or developer", platform: "Your platform controls this" };
  var platformName = function (p) {
    var list = (guides && guides.platforms) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === p) return list[i].label;
    return "your website builder";
  };
  var HELP = {
    wix: "https://support.wix.com/en/search?term=",
    squarespace: "https://support.squarespace.com/hc/en-us/search?query=",
    shopify: "https://help.shopify.com/en/search?q=",
    webflow: "https://help.webflow.com/hc/en-us/search?query=",
    wordpress: "https://wordpress.org/search/",
  };
  var helpUrl = function (p, phrase) {
    var q = encodeURIComponent(phrase);
    if (p === "wordpress") return HELP.wordpress + q + "/";
    return (HELP[p] || "https://www.google.com/search?q=") + q;
  };
  var lowerFirst = function (t) { return t.charAt(0).toLowerCase() + t.slice(1); };

  // Mirrors plainFixes() and supportMessage() in src/plain.ts.
  var plainFix = function (fs, platform, report) {
    var f = fs[0];
    var g = guides && guides.guides[f.id];
    var p = platform && platform !== "other" ? platform : null;
    var ps = p && g && g.platforms ? g.platforms[p] : null;
    var sev = fs.reduce(function (s, x) { return ORDER[x.severity] < ORDER[s] ? x.severity : s; }, f.severity);
    var pages = fs.map(function (x) { return x.url; }).filter(function (u, i, a) { return a.indexOf(u) === i; });
    var title = g ? g.title : f.id;
    var plugin = report.seoPlugin || "Yoast SEO, Rank Math or All in One SEO";
    var steps = ((ps && ps.steps) || (g && g.steps) || [f.fix.recipe]).map(function (s) { return s.replace(/\{seoPlugin\}/g, plugin); });
    var host = new URL(report.origin).hostname;
    var shown = pages.slice(0, 5);
    var message = [
      "Hello,", "",
      "A free SEO check of " + host + " (ShipSEO) found a problem I cannot fix from my editor: " + lowerFirst(title) + ".", "",
      "What it found: " + f.evidence,
      "Affected: " + (pages.length === 1 ? shown[0] : pages.length + " pages, including:\n" + shown.map(function (u) { return "- " + u; }).join("\n")),
      "Suggested fix: " + f.fix.recipe,
      "Check id: " + f.id, "",
      "Could you take a look, or tell me if there is a setting I can change myself?", "",
      "Thank you",
    ].join("\n");
    var who = (ps && ps.who) || (g && g.who) || "developer";
    // Mirrors isLater() in src/plain.ts: optional items, and small things only a hosted builder can change, wait at the end.
    var hosted = false;
    ((guides && guides.platforms) || []).forEach(function (x) { if (x.id === p && x.hosted) hosted = true; });
    var later = sev !== "critical" && sev !== "high" && (!!(g && g.later) || (hosted && sev === "low" && who !== "you"));
    return {
      later: later,
      id: f.id, severity: sev, title: title, why: g ? g.why : "", who: who,
      steps: steps, help: (ps && ps.help) || helpUrl(p, g ? g.search : f.id), pages: pages, evidence: f.evidence, recipe: f.fix.recipe, message: message,
    };
  };

  var copyText = function (btn, text, label) {
    var done = function () {
      btn.textContent = "Copied"; btn.setAttribute("data-done", "");
      setTimeout(function () { btn.textContent = label; btn.removeAttribute("data-done"); }, 1600);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
  };

  // Ticks are kept in this browser only, per site and check.
  var tickKey = function (report) { return "shipseo-done:" + new URL(report.origin).hostname; };
  var loadTicks = function (report) { try { return JSON.parse(localStorage.getItem(tickKey(report)) || "{}"); } catch (e) { return {}; } };
  var saveTicks = function (report, t) { try { localStorage.setItem(tickKey(report), JSON.stringify(t)); } catch (e) {} };

  var renderGroups = function (target, groups, report, platform, onTick) {
    var origin = report.origin;
    target.textContent = "";
    if (!groups.length) { target.appendChild(el("p", "small", "Nothing here.")); return; }
    var ticks = onTick ? loadTicks(report) : null;
    groups.forEach(function (fs) {
      var x = plainFix(fs, platform, report);
      var d = el("details", "finding");
      var sum = el("summary");
      if (onTick) {
        var box = el("input", "tick");
        box.type = "checkbox";
        box.checked = !!ticks[x.id];
        box.setAttribute("aria-label", "Done: " + x.title);
        if (box.checked) d.classList.add("done");
        box.addEventListener("click", function (e) { e.stopPropagation(); });
        box.addEventListener("change", function () {
          var t = loadTicks(report);
          if (box.checked) t[x.id] = 1; else delete t[x.id];
          saveTicks(report, t);
          d.classList.toggle("done", box.checked);
          onTick();
        });
        sum.appendChild(box);
      }
      sum.appendChild(el("span", "pill sev-" + x.severity, PRIORITY[x.severity]));
      sum.appendChild(el("span", "ftitle", x.title));
      var cz = causeOf(x.id);
      sum.appendChild(el("span", "cause cause-" + cz, (guides && guides.causeLabels && guides.causeLabels[cz]) || CAUSE_NAMES[cz]));
      sum.appendChild(el("span", "where", x.pages.length > 1 ? plural(x.pages.length, "page") : short(x.pages[0], origin)));
      d.appendChild(sum);
      var body = el("div", "fbody");
      if (x.why) body.appendChild(el("p", null, x.why));
      body.appendChild(el("p", "who who-" + x.who, WHO[x.who]));
      var ol = el("ol", "steps");
      x.steps.forEach(function (s) { ol.appendChild(el("li", null, s)); });
      body.appendChild(ol);
      var help = el("p", "small");
      var a = el("a", null, platform && platform !== "other" ? "Can't find it? Search " + platformName(platform) + " help" : "Can't find it? Search for help");
      a.href = x.help; a.rel = "noopener";
      help.appendChild(a);
      body.appendChild(help);
      if (x.pages.length > 1) {
        var ul = el("ul", "urls");
        x.pages.slice(0, 12).forEach(function (u) { ul.appendChild(el("li", null, short(u, origin))); });
        if (x.pages.length > 12) ul.appendChild(el("li", "small", "and " + (x.pages.length - 12) + " more in the downloads"));
        body.appendChild(ul);
      }
      if (x.who !== "you") {
        var box = el("div", "code msg");
        box.appendChild(el("span", "lang", "message to send"));
        box.appendChild(el("pre", null, x.message));
        var b = el("button", "copy", "Copy");
        b.type = "button";
        b.addEventListener("click", function () { copyText(b, x.message, "Copy"); });
        box.appendChild(b);
        body.appendChild(box);
      }
      var tech = el("details", "tech");
      tech.appendChild(el("summary", null, "Technical details"));
      var tp = el("p");
      tp.appendChild(el("code", null, x.id));
      tp.appendChild(document.createTextNode(" " + x.evidence));
      tech.appendChild(tp);
      var fix = el("p");
      fix.appendChild(el("b", null, "Fix: "));
      fix.appendChild(document.createTextNode(x.recipe));
      tech.appendChild(fix);
      body.appendChild(tech);
      d.appendChild(body);
      target.appendChild(d);
    });
  };

  // The whole list as plain text, for pasting into notes, an email or a task app.
  var todoText = function (report, platform) {
    var host = new URL(report.origin).hostname;
    var fixes = group(report.findings).map(function (fs) { return plainFix(fs, platform, report); })
      .sort(function (a, b) { return CAUSE_ORDER[causeOf(a.id)] - CAUSE_ORDER[causeOf(b.id)] || ORDER[a.severity] - ORDER[b.severity] || b.pages.length - a.pages.length; });
    var L = ["SEO to-do list for " + host, "Checked with ShipSEO " + report.shipseo + " on " + report.checkedAt.slice(0, 10)];
    if (platform && platform !== "other") L.push("Steps for " + platformName(platform));
    L.push("");
    var hl = report.headlines || {};
    if (hl.blocked) L.push("FIX THIS FIRST: " + hl.blocked, "");
    if (hl.fewPages) L.push("ONLY PART OF THE SITE WAS CHECKED: " + hl.fewPages, "");
    if (!fixes.length) { L.push("Nothing to fix. Well done."); return L.join("\n"); }
    var waiting = fixes.filter(function (f) { return f.later; });
    fixes = fixes.filter(function (f) { return !f.later; });
    ["you", "developer", "platform"].forEach(function (who) {
      var g = fixes.filter(function (f) { return f.who === who; });
      if (!g.length) return;
      L.push(WHO[who].toUpperCase(), "");
      g.forEach(function (f) {
        L.push("[ ] " + f.title + " (" + PRIORITY[f.severity] + ", " + CAUSE_NAMES[causeOf(f.id)].toLowerCase() + (f.pages.length > 1 ? ", " + f.pages.length + " pages" : "") + ")");
        if (f.why) L.push("    Why: " + f.why);
        f.steps.forEach(function (s, i) { L.push("    " + (i + 1) + ". " + s); });
        L.push("    Where: " + f.pages.slice(0, 10).join(", ") + (f.pages.length > 10 ? " and " + (f.pages.length - 10) + " more" : ""));
        L.push("    Help: " + f.help);
        if (who !== "you") { L.push("    Message to send:"); f.message.split("\n").forEach(function (m) { L.push("      " + m); }); }
        L.push("");
      });
    });
    if (waiting.length) {
      L.push("CAN WAIT", "Optional, or small things your website builder mostly looks after.", "");
      waiting.forEach(function (f) { L.push("- " + f.title + (f.pages.length > 1 ? " (" + f.pages.length + " pages)" : "") + ". " + f.why); });
      L.push("");
    }
    L.push("When you have made the changes, check the site again at https://nate-dawg-519.github.io/shipseo/check/ to confirm each one.");
    return L.join("\n");
  };

  var currentPlatform = null;
  // The visitor's two answers, remembered in this browser so a second check needs no clicks.
  var answer = function (name) { var c = form.querySelector('input[name="' + name + '"]:checked'); return c ? c.value : ""; };
  try {
    var saved = JSON.parse(localStorage.getItem("shipseo-ask") || "{}");
    ["how", "want"].forEach(function (k) {
      var r = saved[k] !== undefined && form.querySelector('input[name="' + k + '"][value="' + saved[k] + '"]');
      if (r) r.checked = true;
    });
  } catch (e) {}
  var view = answer("want") || "todo";

  var updateProgress = function (report, total) {
    var t = loadTicks(report);
    var done = Object.keys(t).filter(function (id) { return report.findings.some(function (f) { return f.id === id; }); }).length;
    $("todocount").textContent = total ? done + " of " + total + " done" : "Nothing to do";
    $("todobar").style.width = total ? Math.round((done / total) * 100) + "%" : "100%";
  };

  var paintTodo = function (report) {
    var all = group(report.findings);
    var groups = all.filter(function (fs) { return !plainFix(fs, currentPlatform, report).later; });
    var waiting = all.filter(function (fs) { return plainFix(fs, currentPlatform, report).later; });
    var list = $("todolist");
    list.textContent = "";
    var hl = report.headlines || {};
    if (hl.blocked) { var b = el("div", "note note-urgent"); b.appendChild(el("p", null, "")); b.firstChild.appendChild(el("b", null, "Fix this first. ")); b.firstChild.appendChild(document.createTextNode(hl.blocked)); list.appendChild(b); }
    if (hl.fewPages) { var fp = el("div", "note"); fp.appendChild(el("p", null, "")); fp.firstChild.appendChild(el("b", null, "Only part of the site was checked. ")); fp.firstChild.appendChild(document.createTextNode(hl.fewPages)); list.appendChild(fp); }
    var total = groups.length;
    var tick = function () { updateProgress(report, total); };
    if (!total) list.appendChild(el("p", null, waiting.length ? "Good news: nothing needs fixing now. A few small things can wait until you have time." : "Nothing to fix. Well done."));
    ["you", "developer", "platform"].forEach(function (who) {
      var mine = groups.filter(function (fs) { return plainFix(fs, currentPlatform, report).who === who; });
      if (!mine.length) return;
      var h = el("h3", null, WHO[who]);
      h.appendChild(el("span", "count", plural(mine.length, "thing")));
      list.appendChild(h);
      var box = el("div", "findings");
      list.appendChild(box);
      renderGroups(box, mine, report, currentPlatform, tick);
    });
    if (waiting.length) {
      var wd = el("details", "later");
      var ws = el("summary", null, "Can wait ");
      ws.appendChild(el("span", "count", plural(waiting.length, "thing")));
      wd.appendChild(ws);
      wd.appendChild(el("p", "small", "Optional, or small things your website builder mostly looks after. Worth a look once everything above is done."));
      var wbox = el("div", "findings");
      wd.appendChild(wbox);
      renderGroups(wbox, waiting, report, currentPlatform);
      list.appendChild(wd);
    }
    tick();
  };

  var paint = function (report) {
    $("todo").hidden = view !== "todo";
    $("tech").hidden = view === "todo";
    $("switchview").textContent = view === "todo" ? "Show the full technical report" : "Show the simple to-do list";
    if (view === "todo") return paintTodo(report);
    var safe = report.findings.filter(function (f) { return f.fix.safe; });
    var decide = report.findings.filter(function (f) { return !f.fix.safe; });
    var gs = group(safe), gd = group(decide);
    $("n-ship").textContent = plural(gs.length, "issue");
    $("n-decide").textContent = plural(gd.length, "issue");
    renderGroups($("list-ship"), gs, report, currentPlatform);
    renderGroups($("list-decide"), gd, report, currentPlatform);
  };

  $("switchview").addEventListener("click", function () {
    view = view === "todo" ? "tech" : "todo";
    if (lastReport) paint(lastReport);
  });

  $("platform").addEventListener("change", function () {
    currentPlatform = this.value || null;
    $("pdetected").hidden = true;
    if (lastReport) paint(lastReport);
  });
  $("copytodo").addEventListener("click", function () {
    if (lastReport) copyText(this, todoText(lastReport, currentPlatform), "Copy to-do list");
  });
  $("downloadtodo").addEventListener("click", function () {
    if (!lastReport) return;
    var blob = new Blob([todoText(lastReport, currentPlatform) + "\n"], { type: "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "seo-to-do-" + new URL(lastReport.origin).hostname + ".txt";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  var render = function (report, cached, ageS) {
    lastReport = report;
    var s = report.summary;
    $("rtitle").textContent = "Report for " + new URL(report.origin).hostname;
    var when = cached ? "Checked " + (ageS < 90 ? "moments" : Math.round(ageS / 60) + " minutes") + " ago (cached)" : "Checked just now";
    $("rmeta").textContent = when + ". " + plural(report.crawl.pages, "page") + " crawled in " + (s.durationMs / 1000).toFixed(1) + "s with ShipSEO " + report.shipseo + ".";
    var tiles = $("tiles");
    tiles.textContent = "";
    [
      [s.findings, "findings"],
      [s.bySeverity.critical, "critical"],
      [s.bySeverity.high, "high"],
      [s.safeFixes, "safe to ship"],
      [report.passed.length, "checks passed"],
    ].forEach(function (t) {
      var d = el("div", "tile");
      d.appendChild(el("b", null, String(t[0])));
      d.appendChild(el("span", null, t[1]));
      tiles.appendChild(d);
    });
    // One line that says what kind of problems these are, in the order to read them.
    var counts = { blocks: 0, signals: 0, appearance: 0, polish: 0 };
    group(report.findings).forEach(function (fs) { counts[causeOf(fs[0].id)]++; });
    var cl = $("rcauses");
    if (cl) {
      cl.textContent = "";
      ["blocks", "signals", "appearance", "polish"].forEach(function (c) {
        if (!counts[c]) return;
        cl.appendChild(el("span", "cause cause-" + c, CAUSE_NAMES[c] + ": " + counts[c]));
      });
      cl.hidden = !report.findings.length;
    }
    var partial = $("rpartial");
    var notes = [];
    if (s.partial) notes.push("Partial check: " + s.partial + ".");
    if (report.crawl.hitMax) notes.push("The web checker stops at " + report.limits.maxPages + " pages; run npx shipseo check for the whole site.");
    if (report.crawl.robotsSkipped) notes.push(plural(report.crawl.robotsSkipped, "URL was", "URLs were") + " skipped because robots.txt disallows them.");
    partial.textContent = notes.join(" ");
    partial.hidden = !notes.length;
    // Older checker servers send no platform; the visitor can still choose one.
    var how = answer("how");
    currentPlatform = how || report.platform || null;
    $("platform").value = currentPlatform || "";
    $("pdetected").hidden = !!how || !report.platform;
    view = answer("want") || "todo";
    $("n-passed").textContent = plural(report.passed.length, "check");
    var passed = $("list-passed");
    passed.textContent = "";
    report.passed.forEach(function (id) { passed.appendChild(el("code", null, id)); passed.appendChild(document.createTextNode(" ")); });
    withGuides(function () { paint(report); });
    $("report").hidden = false;
    $("report").scrollIntoView({ block: "start" });
  };

  var busy = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var url = input.value.trim();
    $("error").hidden = true;
    if (!url) { showError("Enter the address of a site, such as example.com."); input.focus(); return; }
    if (sitekey && !token) { showError("Please wait for the anti-bot check under the box to finish, then try again."); return; }
    try { localStorage.setItem("shipseo-ask", JSON.stringify({ how: answer("how"), want: answer("want") })); } catch (err) {}
    busy = true;
    go.disabled = true;
    go.textContent = "Checking…";
    $("report").hidden = true;
    $("plog").textContent = "";
    $("ptarget").textContent = url;
    $("progress").hidden = false;
    var done = function () {
      busy = false;
      go.disabled = false;
      go.textContent = "Check site";
      token = "";
      if (widget !== null && window.turnstile) window.turnstile.reset(widget);
    };
    var gotEnd = false;
    fetch(api + "/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: url, token: token }) })
      .then(function (res) {
        var type = res.headers.get("content-type") || "";
        if (type.indexOf("text/event-stream") !== 0) {
          return res.json().then(function (b) { showError(b.message || "The check could not start."); }, function () { showError("The checker did not answer properly. Try again in a minute."); });
        }
        var reader = res.body.getReader();
        var decoder = new TextDecoder();
        var buf = "";
        var handle = function (block) {
          var ev = (block.match(/^event: (.*)$/m) || [])[1];
          var data = (block.match(/^data: (.*)$/m) || [])[1];
          if (!ev || !data) return;
          var d = JSON.parse(data);
          if (ev === "progress") log(d.message);
          else if (ev === "result") { gotEnd = true; log("done"); render(d.report, d.cached, d.ageS || 0); }
          else if (ev === "error") { gotEnd = true; showError(d.message); }
        };
        var pump = function () {
          return reader.read().then(function (r) {
            if (r.value) buf += decoder.decode(r.value, { stream: true });
            var parts = buf.split("\n\n");
            buf = parts.pop();
            parts.forEach(handle);
            if (!r.done) return pump();
            if (buf.trim()) handle(buf);
            if (!gotEnd) showError("The connection closed before the check finished. Try again in a minute.");
          });
        };
        return pump();
      })
      .catch(function () { showError("Could not reach the checker. Check your connection and try again."); })
      .then(done, done);
  });
})();
