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

  var group = function (findings) {
    var byId = {};
    findings.forEach(function (f) { (byId[f.id] = byId[f.id] || []).push(f); });
    return Object.keys(byId)
      .map(function (id) { return byId[id]; })
      .sort(function (a, b) { return ORDER[a[0].severity] - ORDER[b[0].severity] || b.length - a.length; });
  };

  var renderGroups = function (target, groups, origin) {
    target.textContent = "";
    if (!groups.length) { target.appendChild(el("p", "small", "Nothing here.")); return; }
    groups.forEach(function (fs) {
      var f = fs[0];
      var d = el("details", "finding");
      var sum = el("summary");
      sum.appendChild(el("span", "pill sev-" + f.severity, f.severity));
      sum.appendChild(el("code", null, f.id));
      sum.appendChild(el("span", "where", fs.length > 1 ? plural(fs.length, "page") : short(f.url, origin)));
      d.appendChild(sum);
      var body = el("div", "fbody");
      body.appendChild(el("p", null, f.evidence));
      var fix = el("p");
      fix.appendChild(el("b", null, "Fix: "));
      fix.appendChild(document.createTextNode(f.fix.recipe));
      body.appendChild(fix);
      if (fs.length > 1) {
        var ul = el("ul", "urls");
        fs.slice(0, 12).forEach(function (x) { ul.appendChild(el("li", null, short(x.url, origin))); });
        if (fs.length > 12) ul.appendChild(el("li", "small", "and " + (fs.length - 12) + " more in the JSON download"));
        body.appendChild(ul);
      }
      d.appendChild(body);
      target.appendChild(d);
    });
  };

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
    var partial = $("rpartial");
    var notes = [];
    if (s.partial) notes.push("Partial check: " + s.partial + ".");
    if (report.crawl.hitMax) notes.push("The web checker stops at " + report.limits.maxPages + " pages; run npx shipseo check for the whole site.");
    if (report.crawl.robotsSkipped) notes.push(plural(report.crawl.robotsSkipped, "URL was", "URLs were") + " skipped because robots.txt disallows them.");
    partial.textContent = notes.join(" ");
    partial.hidden = !notes.length;
    var safe = report.findings.filter(function (f) { return f.fix.safe; });
    var decide = report.findings.filter(function (f) { return !f.fix.safe; });
    var gs = group(safe), gd = group(decide);
    $("n-ship").textContent = plural(gs.length, "issue");
    $("n-decide").textContent = plural(gd.length, "issue");
    $("n-passed").textContent = plural(report.passed.length, "check");
    renderGroups($("list-ship"), gs, report.origin);
    renderGroups($("list-decide"), gd, report.origin);
    var passed = $("list-passed");
    passed.textContent = "";
    report.passed.forEach(function (id) { passed.appendChild(el("code", null, id)); passed.appendChild(document.createTextNode(" ")); });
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
