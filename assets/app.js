/* Career Dashboard. Plain JavaScript, no build step.
   Public data: data/*.js (committed). Private data: this browser's localStorage, with export/import. */
(function () {
  "use strict";

  var CD = window.CD || {};
  var KEY = "careerDashboard.v1";
  var THEME_KEY = "careerDashboard.theme";

  var APP_STATUS = ["Applied", "Screening", "Interview", "Offer", "Rejected", "No reply", "Withdrawn"];
  var OPEN_STATUS = ["Applied", "Screening", "Interview"];
  var CO_STATUS = ["Not started", "Checked careers page", "Messaged", "Applied", "Interview", "Rejected", "No opening"];
  var CONTACT_STATUS = ["To connect", "Request sent", "Connected", "In conversation", "Referred me"];
  var SOURCES = ["LinkedIn Jobs", "Company careers page", "Referral", "Recruiter message", "Remote job board", "Other"];
  var HOW = ["LinkedIn Easy Apply", "Company application form", "Email", "Referral", "Platform (e.g. Upwork)", "Other"];
  var FITS = ["High", "Medium", "Low"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var TONE = {
    "Applied": "accent", "Screening": "accent", "Interview": "good", "Offer": "good", "Rejected": "bad",
    "No reply": "warn", "Withdrawn": "", "Not started": "", "Checked careers page": "accent", "Messaged": "accent",
    "No opening": "warn", "To connect": "", "Request sent": "accent", "Connected": "good",
    "In conversation": "good", "Referred me": "good", "High": "good", "Medium": "accent", "Low": "",
    "Proven": "good", "Used": "accent", "Learning": "warn", "Planned": ""
  };

  /* ---------- helpers ---------- */
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var iso = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var todayISO = function () { return iso(new Date()); };
  var addDays = function (s, n) { var d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return iso(d); };
  var fmtDate = function (s) {
    if (!s) return "";
    var p = s.split("-");
    if (p.length !== 3) return esc(s);
    return parseInt(p[2], 10) + " " + MONTHS[parseInt(p[1], 10) - 1] + " " + p[0];
  };
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var slug = function (s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  var pill = function (text, tone) {
    var t = tone != null ? tone : (TONE[text] || "");
    return '<span class="pill ' + t + '">' + esc(text) + "</span>";
  };
  var safeUrl = function (u) { return /^https?:\/\//i.test(u || "") ? u : ""; };
  var link = function (url, label) {
    var u = safeUrl(url);
    return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + "</a>" : "";
  };
  var isDue = function (date, status) { return !!date && date <= todayISO() && OPEN_STATUS.indexOf(status) !== -1; };

  function dayNumber() {
    var start = (CD.profile && CD.profile.startDate) || todayISO();
    var n = Math.floor((new Date(todayISO() + "T00:00:00") - new Date(start + "T00:00:00")) / 86400000) + 1;
    return Math.max(1, Math.min(90, n));
  }

  /* ---------- storage ---------- */
  function defaults() { return { applications: [], contacts: [], companyState: {}, customCompanies: [], updated: null }; }
  var storageOk = true;
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw), d = defaults();
        Object.keys(d).forEach(function (k) { if (o[k] != null) d[k] = o[k]; });
        return d;
      }
    } catch (e) { storageOk = false; }
    return defaults();
  }
  var store = load();
  function save() {
    store.updated = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { storageOk = false; }
    toast(storageOk ? "Saved" : "Could not save in this browser: export a backup");
  }
  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  /* ---------- company data ---------- */
  function allCompanies() {
    var seed = (CD.companies || []).map(function (c) { return Object.assign({}, c, { id: slug(c.name), custom: false }); });
    var custom = store.customCompanies.map(function (c) { return Object.assign({}, c, { custom: true }); });
    return seed.concat(custom).map(function (c) { return Object.assign({}, c, { st: store.companyState[c.id] || {} }); });
  }
  function setCompanyState(id, patch) {
    store.companyState[id] = Object.assign({}, store.companyState[id] || {}, patch);
  }

  /* ---------- form dialog ---------- */
  function fieldHtml(f, v) {
    var val = v != null && v !== "" ? v : (f.def != null ? f.def : "");
    var id = "f-" + f.name, ctl;
    if (f.type === "select") {
      ctl = '<select id="' + id + '" name="' + f.name + '">' + f.options.map(function (o) {
        return "<option" + (o === val ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("") + "</select>";
    } else if (f.type === "textarea") {
      ctl = '<textarea id="' + id + '" name="' + f.name + '" rows="3">' + esc(val) + "</textarea>";
    } else {
      ctl = '<input id="' + id + '" name="' + f.name + '" type="' + (f.type || "text") + '" value="' + esc(val) + '"' +
        (f.required ? " required" : "") + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : "") + ">";
    }
    return '<div class="field' + (f.wide ? " wide" : "") + '"><label for="' + id + '">' + esc(f.label) + "</label>" + ctl + "</div>";
  }
  function openForm(cfg) {
    var dlg = $("#dlg"), form = $("#dlg-form");
    form.innerHTML = "<h2>" + esc(cfg.title) + '</h2><div class="fields">' +
      cfg.fields.map(function (f) { return fieldHtml(f, (cfg.values || {})[f.name]); }).join("") + "</div>" +
      '<div class="actions">' + (cfg.onDelete ? '<button type="button" class="btn danger" id="dlg-del">Delete</button>' : "") +
      '<span class="spacer"></span><button type="button" class="btn" id="dlg-cancel">Cancel</button>' +
      '<button type="submit" class="btn primary">Save</button></div>';
    form.onsubmit = function (e) {
      e.preventDefault();
      var o = {};
      new FormData(form).forEach(function (v, k) { o[k] = String(v).trim(); });
      cfg.onSave(o); save(); dlg.close(); route();
    };
    $("#dlg-cancel").onclick = function () { dlg.close(); };
    if (cfg.onDelete) {
      $("#dlg-del").onclick = function () {
        if (window.confirm("Delete this entry?")) { cfg.onDelete(); save(); dlg.close(); route(); }
      };
    }
    dlg.showModal();
  }

  /* ---------- ui state (filters survive re-render) ---------- */
  var ui = {
    tracker: { q: "", status: "" },
    companies: { q: "", group: "", fit: "", status: "" },
    contacts: { q: "", status: "" }
  };

  /* ---------- views ---------- */
  var views = {};
  var currentView = "overview";

  function head(title, sub, actionsHtml) {
    return '<div class="page-head"><div><span class="tag">&gt;_ ' + esc(currentView) + '</span><h1>' + esc(title) + "</h1>" + (sub ? '<p class="sub">' + sub + "</p>" : "") +
      "</div><div>" + (actionsHtml || "") + "</div></div>";
  }
  function privateBanner() {
    return storageOk
      ? '<div class="banner">Private page. What you enter here is saved only in this browser and is never part of the public site. Use Export backup to keep a copy.</div>'
      : '<div class="banner warn">This browser is blocking local storage, so changes will not be kept. Export a backup before leaving.</div>';
  }

  /* Overview = landing page + mission control */
  var ICON = {
    target: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    brief: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="18" height="13" rx="0"/><path d="M9 7V4h6v3M3 13h18"/></svg>',
    award: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>'
  };
  var fx = { raf: 0, timers: [], io: null };
  function fxStop() {
    cancelAnimationFrame(fx.raf);
    fx.timers.forEach(clearTimeout); fx.timers = [];
    if (fx.io) { fx.io.disconnect(); fx.io = null; }
  }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function later(fn, ms) { fx.timers.push(setTimeout(fn, ms)); }

  function heroCanvas() {
    var c = $("#fx"); if (!c) return;
    var ctx = c.getContext("2d"), chars = "01{}[]<>/$#%&;=+*ABCDEF".split(""), cols, drops, size = 16;
    function fit() {
      var r = c.parentNode.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = r.width * dpr; c.height = r.height * dpr; c.style.width = r.width + "px"; c.style.height = r.height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(r.width / size); drops = [];
      for (var i = 0; i < cols; i++) drops.push(Math.random() * -40);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, r.width, r.height);
    }
    fit();
    window.addEventListener("resize", fit, { passive: true });
    var last = 0;
    function draw(t) {
      if (!document.body.contains(c)) { window.removeEventListener("resize", fit); return; }
      fx.raf = requestAnimationFrame(draw);
      if (t - last < 60) return; last = t;
      var w = c.clientWidth, h = c.clientHeight;
      ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(0, 0, w, h);
      ctx.font = "13px 'Fira Code', monospace";
      for (var i = 0; i < cols; i++) {
        var y = drops[i] * size;
        ctx.fillStyle = Math.random() > 0.96 ? "rgba(255,255,255,0.9)" : "rgba(175,255,0,0.55)";
        ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * size, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.6;
      }
    }
    if (reduce) { draw(100); cancelAnimationFrame(fx.raf); } else fx.raf = requestAnimationFrame(draw);
  }

  function typeRoles() {
    var el = $("#typed"); if (!el) return;
    var roles = ["Penetration Tester", "Web, API & Cloud Security", "Ethical Hacker", "VAPT Specialist"], r = 0, i = 0, del = false;
    if (reduce) { el.textContent = roles[0]; return; }
    (function tick() {
      if (!document.body.contains(el)) return;
      var word = roles[r];
      el.textContent = word.slice(0, i);
      if (!del && i === word.length) { del = true; return later(tick, 1700); }
      if (del && i === 0) { del = false; r = (r + 1) % roles.length; return later(tick, 350); }
      i += del ? -1 : 1;
      later(tick, del ? 28 : 70);
    })();
  }

  function runTerminal(lines) {
    var box = $("#term"); if (!box) return;
    if (reduce) { box.innerHTML = lines.map(function (l) { return '<div class="' + l.c + '">' + l.t + "</div>"; }).join(""); return; }
    var li = 0;
    (function next() {
      if (!document.body.contains(box) || li >= lines.length) { if (box) box.insertAdjacentHTML("beforeend", '<div class="p"><span class="caret"></span></div>'); return; }
      var l = lines[li++], row = document.createElement("div"); row.className = l.c; box.appendChild(row);
      var k = 0, plain = l.t.replace(/<[^>]+>/g, "");
      if (l.c.indexOf("out") !== -1) { row.innerHTML = l.t; return later(next, 260); }
      (function typeCh() {
        if (!document.body.contains(row)) return;
        row.textContent = plain.slice(0, ++k);
        if (k < plain.length) later(typeCh, 22); else { row.innerHTML = l.t; later(next, 320); }
      })();
    })();
  }

  function countUp() {
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var to = parseInt(el.dataset.count, 10), start = null;
      if (reduce || !to) { el.textContent = to; return; }
      (function step(t) {
        if (!document.body.contains(el)) return;
        if (start === null) start = t;
        var p = Math.min((t - start) / 900, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  }

  function reveal() {
    var els = document.querySelectorAll(".reveal");
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    fx.io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { var t = x.target; t.classList.add("in"); fx.io.unobserve(t); setTimeout(function () { t.style.transitionDelay = ""; }, 1000); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e, i) { e.style.transitionDelay = (i % 4) * 70 + "ms"; fx.io.observe(e); });
  }

  views.overview = {
    html: function () {
      var p = CD.profile || {}, day = dayNumber();
      var apps = store.applications;
      var open = apps.filter(function (a) { return OPEN_STATUS.indexOf(a.status) !== -1; });
      var interviews = apps.filter(function (a) { return a.status === "Interview" || a.status === "Offer"; });
      var dueApps = open.filter(function (a) { return isDue(a.followUp, a.status); });
      var dueContacts = store.contacts.filter(function (c) { return c.nextFollowUp && c.nextFollowUp <= todayISO() && c.status !== "Referred me"; });
      var cs = allCompanies();
      var checked = cs.filter(function (c) { return c.st.status && c.st.status !== "Not started"; }).length;
      var latest = (CD.log || []).slice().sort(function (a, b) { return b.day - a.day; })[0];
      var links = (p.links || []).map(function (l) { return link(l.url, l.label); }).join("");

      var dueList = dueApps.map(function (a) {
        return '<li><span class="l"><a href="#tracker">' + esc(a.company) + '</a> <span class="muted">' + esc(a.role) + '</span></span><span class="due date">' + fmtDate(a.followUp) + "</span></li>";
      }).concat(dueContacts.map(function (c) {
        return '<li><span class="l"><a href="#contacts">' + esc(c.name) + '</a> <span class="muted">' + esc(c.company) + '</span></span><span class="due date">' + fmtDate(c.nextFollowUp) + "</span></li>";
      })).join("");

      var pillars = [
        ["01", "Proven impact", "25+ penetration tests across web applications, APIs and networks, with 7+ vulnerabilities reported to development teams and retested to confirm the fixes."],
        ["02", "Cloud foundation", "AWS Certified Solutions Architect Associate and Cloud Practitioner, both passed in November 2026."],
        ["03", "Verified credentials", "CEH Master, CEH and CCT from EC-Council, plus ISO/IEC 27001 Lead Auditor and CRTOM."],
        ["04", "Active practice", "Top 1% globally on TryHackMe, with the Junior Penetration Tester and SOC Level 1 paths completed."]
      ].map(function (x) {
        return '<div class="card pillar reveal"><span class="n">' + x[0] + "</span><h3>" + x[1] + "</h3><p>" + x[2] + "</p></div>";
      }).join("");

      var tool = (CD.skills || []).map(function (g) {
        return '<div class="card reveal"><h3>' + esc(g.group) + '</h3><div class="chips tight">' + g.items.map(function (i) {
          return pill(i.name, i.status === "Proven" ? "good" : i.status === "Used" ? "accent" : i.status === "Learning" ? "warn" : "");
        }).join("") + "</div></div>";
      }).join("");

      var certs = (CD.certs || []).map(function (c) {
        return '<div class="card cert reveal"><div class="seal">' + ICON.shield + "</div><h3>" + esc(c.name) + '</h3><div class="kv"><span>Issued by</span><b>' + esc(c.issuer || "-") + '</b></div><div class="kv"><span>Date</span><b>' + esc(c.date || "-") + "</b></div></div>";
      }).join("");

      return '<section class="hero"><canvas id="fx" aria-hidden="true"></canvas><div class="hero-shade"></div><div class="scan" aria-hidden="true"></div>' +
        '<div class="hero-in"><div class="hero-copy">' +
        '<span class="tag live"><i class="pulse"></i>&gt;_ SYSTEM ONLINE</span>' +
        '<h1 class="hero-name">' + esc(p.name || "Md Rahim Rahman") + "</h1>" +
        '<div class="hero-role"><span id="typed"></span><span class="caret"></span></div>' +
        '<p class="hero-lead">Finding the vulnerabilities that matter before attackers do. This dashboard tracks my road to a full-time penetration testing role, from daily progress to every application.</p>' +
        '<div class="hero-cta"><a class="btn primary" href="#tracker">Open job tracker &rarr;</a><a class="btn" href="#roadmap">View roadmap</a></div>' +
        '<div class="hero-links">' + links + "</div></div>" +
        '<div class="hero-side"><div class="term"><div class="term-bar"><i></i><i></i><i></i><span>rahimsec@career:~</span></div><div class="term-body" id="term"></div></div>' +
        '<div class="mini-row"><div class="card mini"><span class="ic">' + ICON.target + '</span><b>CTF</b><small>Top 1% Global Rank</small></div>' +
        '<div class="card mini"><span class="ic">' + ICON.brief + '</span><b>Experience</b><small>AppSec | VAPT | Pentest</small></div>' +
        '<div class="card mini"><span class="ic">' + ICON.award + '</span><b>Certified</b><small>CEH Master | CCT | AWS</small></div></div></div></div>' +
        '<a class="scroll-hint" href="#mission" aria-label="Scroll down"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></a></section>' +

        '<section class="sec" id="mission"><div class="sec-head reveal"><span class="tag">&gt;_ mission control</span><h2>Where things stand today</h2><p>' + esc(p.challenge || "") + ". Live numbers from this dashboard.</p></div>" +
        '<div class="grid cols-4">' +
        '<div class="card stat reveal"><div class="num">Day <span data-count="' + day + '">0</span><span class="muted">/90</span></div><div class="lbl">90-day challenge</div><div class="bar"><i style="width:' + Math.round(day / 90 * 100) + '%"></i></div></div>' +
        '<div class="card stat reveal"><div class="num" data-count="' + apps.length + '">0</div><div class="lbl">Applications sent (' + open.length + ' open)</div></div>' +
        '<div class="card stat reveal"><div class="num" data-count="' + interviews.length + '">0</div><div class="lbl">Interviews and offers</div></div>' +
        '<div class="card stat reveal"><div class="num"><span data-count="' + checked + '">0</span><span class="muted">/' + cs.length + '</span></div><div class="lbl">Companies checked</div></div></div>' +
        '<div class="grid cols-2" style="margin-top:16px"><div class="stack">' +
        '<div class="card reveal"><h2>Follow-ups due</h2>' + (dueList ? '<ul class="list">' + dueList + "</ul>" : '<p class="muted">Nothing due. Follow-up dates appear here once they pass.</p>') + "</div>" +
        '<div class="card reveal"><h2>Goals</h2><ul>' + (CD.goals || []).map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul></div></div>" +
        '<div class="card reveal"><h2>Latest log entry</h2>' + (latest ? '<p><strong>Day ' + latest.day + " &middot; " + esc(latest.title) + '</strong><br><span class="muted">' + fmtDate(latest.date) + "</span></p><ul>" +
          latest.did.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + '</ul><p class="muted" style="margin-top:10px">Next: ' + esc(latest.next) + '</p><a class="btn small" href="#log">Open full log</a>' : '<p class="muted">No entries yet.</p>') + "</div></div></section>" +

        '<section class="sec"><div class="sec-head reveal"><span class="tag">&gt;_ expertise</span><h2>Professional expertise</h2><p>Measurable impact through vulnerability identification and strategic risk mitigation.</p></div><div class="grid cols-2">' + pillars + "</div></section>" +
        '<section class="sec"><div class="sec-head reveal"><span class="tag">&gt;_ toolkit</span><h2>Technical toolkit</h2><p>Green means proven by a certificate or client work. Edit data/skills.js to update.</p></div><div class="grid cols-2">' + tool + "</div></section>" +
        '<section class="sec"><div class="sec-head reveal"><span class="tag">&gt;_ credentials</span><h2>Certification gallery</h2><p>Industry-recognised credentials validating technical proficiency.</p></div><div class="grid cols-3">' + certs + "</div></section>" +
        '<section class="cta reveal"><h2>Next move: turn research into conversations</h2><p>Track every company, contact and follow-up in one place.</p><div class="hero-cta" style="justify-content:center"><a class="btn primary" href="#companies">Browse companies</a><a class="btn" href="#contacts">Open contacts</a></div></section>';
    },
    after: function () {
      heroCanvas(); typeRoles();
      var day = dayNumber();
      runTerminal([
        { c: "p", t: '<span class="g">$</span> whoami' },
        { c: "out", t: "rahimsec &mdash; penetration tester" },
        { c: "p", t: '<span class="g">$</span> status --challenge' },
        { c: "out", t: 'Career Crackerz &middot; <span class="g">Day ' + day + "/90</span>" },
        { c: "p", t: '<span class="g">$</span> ls ./focus' },
        { c: "out", t: "web&nbsp; api&nbsp; cloud&nbsp; network" }
      ]);
    }
  };

  /* Roadmap */
  views.roadmap = {
    html: function () {
      var stateLabel = { done: "Done", doing: "In progress", next: "Next", later: "Later" };
      return head("Roadmap", "The 90-day plan and the longer goals. Edit data/roadmap.js to change it.") +
        '<div class="grid cols-2">' + (CD.roadmap || []).map(function (ph) {
          return '<div class="card phase"><div><span class="muted mono">' + esc(ph.phase) + "</span><h2>" + esc(ph.title) + " " + pill(stateLabel[ph.state] || ph.state, ph.state === "done" ? "good" : ph.state === "doing" ? "accent" : "") + "</h2></div><ul>" +
            ph.items.map(function (i) { return '<li><span class="dot ' + i.s + '"></span><span>' + esc(i.t) + "</span></li>"; }).join("") + "</ul></div>";
        }).join("") + "</div>";
    }
  };

  /* Skills */
  views.skills = {
    html: function () {
      var certs = (CD.certs || []).map(function (c) {
        return '<li><span class="l">' + esc(c.name) + (c.issuer ? ' <span class="muted">· ' + esc(c.issuer) + "</span>" : "") + '</span><span class="muted date">' + esc(c.date) + "</span></li>";
      }).join("");
      return head("Skills and certificates", "Proven means a certificate or client work backs it. Edit data/skills.js and data/profile.js.") +
        '<div class="grid cols-2"><div class="stack">' + (CD.skills || []).map(function (g) {
          return '<div class="card skill-group"><h2>' + esc(g.group) + "</h2>" + g.items.map(function (i) {
            return '<div class="skill-row"><span>' + esc(i.name) + "</span>" + pill(i.status) + '<span class="muted note">' + esc(i.note) + "</span></div>";
          }).join("") + "</div>";
        }).join("") + '</div><div class="card" style="align-self:start"><h2>Certificates</h2><ul class="list">' + certs + "</ul></div></div>";
    }
  };

  /* 90-day log + post builder */
  views.log = {
    html: function () {
      var day = dayNumber();
      var entries = (CD.log || []).slice().sort(function (a, b) { return b.day - a.day; }).map(function (e) {
        return '<div class="card log-entry"><div><div class="d">Day ' + e.day + '</div><div class="muted">' + fmtDate(e.date) + "</div></div><div><h3>" + esc(e.title) + "</h3><ul>" +
          e.did.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + '</ul><p class="muted" style="margin:0">Learned: ' + esc(e.learned) + " Next: " + esc(e.next) + "</p></div></div>";
      }).join("");
      return head("90-day log", "One entry per day. Add entries to data/log.js. The builder below writes the daily post for you.") +
        '<div class="card" style="margin-bottom:14px"><h2>Daily post builder</h2><div class="fields">' +
        '<div class="field"><label for="pb-day">Day number</label><input id="pb-day" type="number" min="1" max="90" value="' + day + '"></div>' +
        '<div class="field"><label for="pb-title">Short title (optional)</label><input id="pb-title" type="text"></div>' +
        '<div class="field wide"><label for="pb-did">What I did (one per line)</label><textarea id="pb-did" rows="4"></textarea></div>' +
        '<div class="field wide"><label for="pb-learned">What I learned</label><textarea id="pb-learned" rows="2"></textarea></div>' +
        '<div class="field wide"><label for="pb-next">Tomorrow</label><input id="pb-next" type="text"></div></div>' +
        '<div class="toolbar" style="margin-top:12px"><button class="btn primary" id="pb-gen" type="button">Generate post</button><button class="btn" id="pb-copy" type="button">Copy</button></div>' +
        '<textarea class="post" id="pb-out" aria-label="Generated post" placeholder="Your post appears here"></textarea></div>' +
        '<div class="stack">' + entries + "</div>";
    },
    after: function () {
      $("#pb-gen").onclick = function () {
        var day = $("#pb-day").value || dayNumber(), title = $("#pb-title").value.trim();
        var did = $("#pb-did").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
        var out = "Day " + day + "/90 | Career Crackerz" + (title ? " | " + title : "") + "\n\nWhat I did today\n" +
          did.map(function (d) { return "→ " + d; }).join("\n") + "\n\nWhat I learned\n" + $("#pb-learned").value.trim() +
          "\n\nTomorrow: " + $("#pb-next").value.trim() + "\n\n#CareerCrackerz #ProgrammingHero #PenetrationTesting #CyberSecurity";
        $("#pb-out").value = out;
      };
      $("#pb-copy").onclick = function () {
        var ta = $("#pb-out");
        if (!ta.value) { toast("Generate the post first"); return; }
        var ok = function () { toast("Copied"); };
        var fallback = function () { ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Select the text and copy it"); } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, fallback); else fallback();
      };
    }
  };

  /* Tracker */
  function appFields(extra) {
    return [
      { name: "company", label: "Company", required: true },
      { name: "role", label: "Role", required: true },
      { name: "dateApplied", label: "Date applied", type: "date", def: todayISO() },
      { name: "status", label: "Status", type: "select", options: APP_STATUS, def: "Applied" },
      { name: "source", label: "Source (where you found it)", type: "select", options: SOURCES },
      { name: "howApplied", label: "How you applied", type: "select", options: HOW },
      { name: "jobUrl", label: "Job link", type: "url", ph: "https://" },
      { name: "companyUrl", label: "Company website", type: "url", ph: "https://" },
      { name: "resume", label: "Resume version", def: "Resume v1" },
      { name: "followUp", label: "Follow-up date (blank = +7 days)", type: "date" },
      { name: "contact", label: "Contact at the company", wide: true, ph: "Name, role (also add them in Contacts)" },
      { name: "notes", label: "Notes", type: "textarea", wide: true }
    ];
  }
  function openAppForm(app, prefill) {
    var isNew = !app;
    openForm({
      title: isNew ? "Add application" : "Edit application",
      fields: appFields(),
      values: app || prefill || {},
      onSave: function (o) {
        if (!o.followUp && o.dateApplied) o.followUp = addDays(o.dateApplied, 7);
        var cid = (app && app.companyId) || (prefill && prefill.companyId) || "";
        if (isNew) store.applications.push(Object.assign({ id: uid(), companyId: cid }, o));
        else Object.assign(app, o);
        if (cid && (o.status === "Applied" || o.status === "Interview")) setCompanyState(cid, { status: o.status, last: o.dateApplied });
      },
      onDelete: isNew ? null : function () { store.applications = store.applications.filter(function (a) { return a.id !== app.id; }); }
    });
  }
  views.tracker = {
    html: function () {
      var counts = {};
      store.applications.forEach(function (a) { counts[a.status] = (counts[a.status] || 0) + 1; });
      var chips = APP_STATUS.filter(function (s) { return counts[s]; }).map(function (s) { return pill(s + " " + counts[s]); }).join("");
      return head("Application tracker", "Every application, where it came from and when to follow up. " + '<span class="tag-private">Saved in this browser only.</span>',
        '<button class="btn primary" data-action="add-app" type="button">Add application</button>') + privateBanner() +
        (chips ? '<div class="chips">' + chips + "</div>" : "") +
        '<div class="toolbar"><input type="search" id="q" placeholder="Search company, role, notes" value="' + esc(ui.tracker.q) + '">' +
        '<select id="fs"><option value="">All statuses</option>' + APP_STATUS.map(function (s) { return "<option" + (ui.tracker.status === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + '</select><span class="count" id="count"></span></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Company and role</th><th>Applied</th><th>Source</th><th>Status</th><th>Follow-up</th><th>Links</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>';
    },
    after: function () {
      function fill() {
        var q = ui.tracker.q.toLowerCase(), st = ui.tracker.status;
        var list = store.applications.filter(function (a) {
          return (!st || a.status === st) && (!q || (a.company + " " + a.role + " " + (a.notes || "") + " " + (a.contact || "")).toLowerCase().indexOf(q) !== -1);
        }).sort(function (a, b) { return (b.dateApplied || "").localeCompare(a.dateApplied || ""); });
        $("#count").textContent = list.length + " of " + store.applications.length;
        $("#rows").innerHTML = list.length ? list.map(function (a) {
          return "<tr><td><strong>" + esc(a.company) + '</strong><span class="meta">' + esc(a.role) + (a.resume ? " · " + esc(a.resume) : "") + "</span></td>" +
            '<td class="date">' + fmtDate(a.dateApplied) + '</td><td>' + esc(a.source) + '<span class="meta">' + esc(a.howApplied) + "</span></td><td>" + pill(a.status) + "</td>" +
            '<td class="date' + (isDue(a.followUp, a.status) ? " due" : "") + '">' + fmtDate(a.followUp) + '</td><td><div class="links">' + link(a.jobUrl, "Job") + link(a.companyUrl, "Website") + "</div></td>" +
            '<td><button class="btn small" data-action="edit-app" data-id="' + a.id + '" type="button">Edit</button></td></tr>';
        }).join("") : '<tr><td colspan="7" class="empty">' + (store.applications.length ? "No applications match." : "No applications yet. Add your first one, or open Companies and press Track on a company.") + "</td></tr>";
      }
      $("#q").oninput = function (e) { ui.tracker.q = e.target.value; fill(); };
      $("#fs").onchange = function (e) { ui.tracker.status = e.target.value; fill(); };
      fill();
    }
  };

  /* Companies */
  function companyFields() {
    return [
      { name: "name", label: "Company name", required: true },
      { name: "group", label: "Group", type: "select", options: ["Pentest & security firms", "Software & product companies", "Banks, fintech & telco", "Government", "Remote & global", "Other"] },
      { name: "location", label: "Location" },
      { name: "fit", label: "Fit for you", type: "select", options: FITS, def: "Medium" },
      { name: "what", label: "What they do", wide: true },
      { name: "careersUrl", label: "Careers page link", type: "url", wide: true, ph: "https://" }
    ];
  }
  views.companies = {
    html: function () {
      var cs = allCompanies();
      var groups = Array.from(new Set(cs.map(function (c) { return c.group; })));
      var opt = function (arr, cur, all) { return '<option value="">' + all + "</option>" + arr.map(function (s) { return "<option" + (cur === s ? " selected" : "") + ">" + esc(s) + "</option>"; }).join(""); };
      return head("Companies", "Seed list compiled 29 Nov 2026 from public directories and listings. It does not confirm any open position: check each careers page.",
        '<button class="btn" data-action="add-company" type="button">Add company</button>') + privateBanner() +
        '<div class="toolbar"><input type="search" id="q" placeholder="Search name or description" value="' + esc(ui.companies.q) + '">' +
        '<select id="fg">' + opt(groups, ui.companies.group, "All groups") + '</select><select id="ff">' + opt(FITS, ui.companies.fit, "Any fit") + '</select>' +
        '<select id="fs">' + opt(CO_STATUS, ui.companies.status, "Any status") + '</select><span class="count" id="count"></span></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Company</th><th>Group</th><th>Fit</th><th>What they do</th><th>Status</th><th>Links</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>';
    },
    after: function () {
      var cs = allCompanies();
      function fill() {
        var u = ui.companies, q = u.q.toLowerCase();
        var list = cs.filter(function (c) {
          var st = c.st.status || "Not started";
          return (!u.group || c.group === u.group) && (!u.fit || c.fit === u.fit) && (!u.status || st === u.status) &&
            (!q || (c.name + " " + (c.what || "") + " " + (c.location || "")).toLowerCase().indexOf(q) !== -1);
        });
        $("#count").textContent = list.length + " of " + cs.length;
        $("#rows").innerHTML = list.length ? list.map(function (c) {
          var note = c.st.notes || c.note || "";
          return '<tr><td><strong>' + esc(c.name) + '</strong><span class="meta">' + esc(c.location || "") + "</span></td><td>" + esc(c.group) + "</td><td>" + pill(c.fit) + "</td>" +
            "<td>" + esc(c.what || "") + (note ? '<span class="meta">' + esc(note) + "</span>" : "") + '<span class="meta">Source: ' + esc(c.source || "added by you") + "</span></td>" +
            "<td>" + pill(c.st.status || "Not started") + (c.st.last ? '<span class="meta">' + fmtDate(c.st.last) + "</span>" : "") + '</td><td><div class="links">' +
            link(c.st.careersUrl || c.careersUrl, "Careers") + link(c.jobLink, "Job listing") + "</div></td>" +
            '<td><div class="links"><button class="btn small" data-action="edit-company" data-cid="' + c.id + '" type="button">Update</button>' +
            '<button class="btn small" data-action="track-company" data-cid="' + c.id + '" type="button">Track</button></div></td></tr>';
        }).join("") : '<tr><td colspan="7" class="empty">No companies match.</td></tr>';
      }
      $("#q").oninput = function (e) { ui.companies.q = e.target.value; fill(); };
      $("#fg").onchange = function (e) { ui.companies.group = e.target.value; fill(); };
      $("#ff").onchange = function (e) { ui.companies.fit = e.target.value; fill(); };
      $("#fs").onchange = function (e) { ui.companies.status = e.target.value; fill(); };
      fill();
    }
  };

  /* Contacts */
  function contactFields() {
    return [
      { name: "name", label: "Name", required: true },
      { name: "company", label: "Company" },
      { name: "title", label: "Role / title" },
      { name: "linkedin", label: "LinkedIn profile link", type: "url", ph: "https://linkedin.com/in/..." },
      { name: "status", label: "Connection status", type: "select", options: CONTACT_STATUS },
      { name: "lastContact", label: "Last contacted", type: "date" },
      { name: "nextFollowUp", label: "Next follow-up", type: "date" },
      { name: "guidance", label: "Guidance they gave (advice, what they look for)", type: "textarea", wide: true },
      { name: "notes", label: "Follow-up notes (what to say next)", type: "textarea", wide: true }
    ];
  }
  views.contacts = {
    html: function () {
      return head("Contacts", "People to connect with at your target companies. " + '<span class="tag-private">Saved in this browser only.</span>',
        '<button class="btn primary" data-action="add-contact" type="button">Add contact</button>') + privateBanner() +
        '<div class="card" style="margin-bottom:14px"><h3>Who to look for at each company</h3><p class="muted" style="margin:0">A security lead or head of security, a penetration tester on the team, a talent acquisition person, and an engineering manager who recently posted a role. Keep a name, role, public LinkedIn link and your own notes. Nothing private about them.</p></div>' +
        '<div class="toolbar"><input type="search" id="q" placeholder="Search name, company, notes" value="' + esc(ui.contacts.q) + '"><select id="fs"><option value="">Any status</option>' +
        CONTACT_STATUS.map(function (s) { return "<option" + (ui.contacts.status === s ? " selected" : "") + ">" + s + "</option>"; }).join("") + '</select><span class="count" id="count"></span></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Person</th><th>Company</th><th>Status</th><th>Next follow-up</th><th>Guidance and notes</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>';
    },
    after: function () {
      function fill() {
        var q = ui.contacts.q.toLowerCase(), st = ui.contacts.status;
        var list = store.contacts.filter(function (c) {
          return (!st || c.status === st) && (!q || (c.name + " " + (c.company || "") + " " + (c.notes || "") + " " + (c.guidance || "")).toLowerCase().indexOf(q) !== -1);
        });
        $("#count").textContent = list.length + " of " + store.contacts.length;
        $("#rows").innerHTML = list.length ? list.map(function (c) {
          var due = c.nextFollowUp && c.nextFollowUp <= todayISO() && c.status !== "Referred me";
          return "<tr><td><strong>" + esc(c.name) + '</strong><span class="meta">' + esc(c.title || "") + '</span><div class="links">' + link(c.linkedin, "LinkedIn") + "</div></td><td>" + esc(c.company || "") + "</td><td>" + pill(c.status) +
            (c.lastContact ? '<span class="meta">Last: ' + fmtDate(c.lastContact) + "</span>" : "") + '</td><td class="date' + (due ? " due" : "") + '">' + fmtDate(c.nextFollowUp) + "</td><td>" +
            (c.guidance ? "<strong>Guidance:</strong> " + esc(c.guidance) + "<br>" : "") + (c.notes ? esc(c.notes) : "") + '</td><td><button class="btn small" data-action="edit-contact" data-id="' + c.id + '" type="button">Edit</button></td></tr>';
        }).join("") : '<tr><td colspan="6" class="empty">' + (store.contacts.length ? "No contacts match." : "No contacts yet. Add the people you connect with at each company.") + "</td></tr>";
      }
      $("#q").oninput = function (e) { ui.contacts.q = e.target.value; fill(); };
      $("#fs").onchange = function (e) { ui.contacts.status = e.target.value; fill(); };
      fill();
    }
  };

  /* Docs */
  views.docs = {
    html: function () {
      return head("Procedure", "How the job hunt runs from first search to offer, and how to keep this dashboard up to date.") +
        '<div class="stack">' + (CD.docs || []).map(function (s) {
          return '<div class="card"><h2>' + esc(s.title) + '</h2><ol class="steps">' + s.steps.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol></div>";
        }).join("") + "</div>";
    }
  };

  /* Sample report */
  views.report = {
    html: function () {
      var f = "assets/sample-report/RahimSec_Sanitised_Pentest_Report.pdf";
      return head("Sample Report", "A sanitised web application and API penetration test report. All client details are removed, and the client agreed to this use.",
          '<a class="btn primary" href="' + f + '" target="_blank" rel="noopener">Open PDF</a> <a class="btn" href="' + f + '" download>Download</a>') +
        '<div class="stack"><div class="card"><h2>What is inside</h2><ul class="steps">' +
        "<li>Scope, rules of engagement, tools and testing checklist</li>" +
        "<li>4 detailed findings (3 Critical, 1 High) with CVSS vector, CWE, OWASP mapping, impact, steps, proof of concept and fixes</li>" +
        "<li>Positive observations, remediation roadmap and raw scan appendix</li>" +
        "</ul></div>" +
        '<div class="card"><h2>Preview</h2><iframe src="' + f + '#view=FitH" title="Sanitised pentest report" style="width:100%;height:80vh;border:1px solid var(--line,#333);background:#fff"></iframe>' +
        '<p class="muted" style="margin-top:10px">If the preview does not load on your phone, use Open PDF.</p></div></div>';
    }
  };

  /* ---------- actions ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-action]");
    if (!b) return;
    var a = b.dataset.action, id = b.dataset.id, cid = b.dataset.cid;
    var find = function (list) { return list.filter(function (x) { return x.id === id; })[0]; };
    if (a === "add-app") openAppForm(null);
    else if (a === "edit-app") openAppForm(find(store.applications));
    else if (a === "add-contact") openForm({ title: "Add contact", fields: contactFields(), values: { status: "To connect" }, onSave: function (o) { store.contacts.push(Object.assign({ id: uid() }, o)); } });
    else if (a === "edit-contact") {
      var c = find(store.contacts);
      openForm({ title: "Edit contact", fields: contactFields(), values: c, onSave: function (o) { Object.assign(c, o); }, onDelete: function () { store.contacts = store.contacts.filter(function (x) { return x.id !== c.id; }); } });
    } else if (a === "add-company") {
      openForm({ title: "Add company", fields: companyFields(), onSave: function (o) {
        store.customCompanies.push({ id: "c-" + uid(), name: o.name, group: o.group, location: o.location, fit: o.fit, what: o.what, careersUrl: o.careersUrl, source: "added by you" });
      } });
    } else if (a === "edit-company") {
      var co = allCompanies().filter(function (x) { return x.id === cid; })[0];
      openForm({
        title: "Update " + co.name,
        fields: [
          { name: "status", label: "Status", type: "select", options: CO_STATUS, def: "Not started" },
          { name: "last", label: "Last action date", type: "date" },
          { name: "careersUrl", label: "Careers page link", type: "url", wide: true, ph: "https://" },
          { name: "notes", label: "Notes", type: "textarea", wide: true }
        ],
        values: { status: co.st.status, last: co.st.last, careersUrl: co.st.careersUrl || co.careersUrl, notes: co.st.notes },
        onSave: function (o) { setCompanyState(cid, o); },
        onDelete: co.custom ? function () { store.customCompanies = store.customCompanies.filter(function (x) { return x.id !== cid; }); } : null
      });
    } else if (a === "track-company") {
      var tc = allCompanies().filter(function (x) { return x.id === cid; })[0];
      openAppForm(null, { company: tc.name, companyId: tc.id, jobUrl: tc.jobLink || "", companyUrl: "", source: tc.jobLink ? "Remote job board" : "Company careers page" });
    }
  });

  /* ---------- backup, theme ---------- */
  $("#btn-export").onclick = function () {
    var blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "career-dashboard-backup-" + todayISO() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast("Backup downloaded. Keep it private.");
  };
  $("#btn-import").onclick = function () { $("#file-import").click(); };
  $("#file-import").onchange = function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var o = JSON.parse(r.result);
        if (!o || !Array.isArray(o.applications) || !Array.isArray(o.contacts)) throw new Error("bad file");
        if (!window.confirm("Replace the data in this browser with this backup?")) return;
        store = Object.assign(defaults(), o); save(); route();
      } catch (err) { toast("That file is not a dashboard backup"); }
    };
    r.readAsText(f); e.target.value = "";
  };

  /* Projects: public portfolio of what I built. Data lives in data/projects.js */
  views.projects = {
    html: function () {
      var list = CD.projects || [];
      var link = function (l) {
        var ext = l.internal ? "" : ' target="_blank" rel="noopener noreferrer"';
        return '<a class="btn' + (l.primary ? " primary" : "") + '" href="' + esc(l.url) + '"' + ext + ">" + esc(l.label) + "</a>";
      };
      var ul = function (items, cls) {
        return items.length ? '<ul class="' + (cls || "") + '">' + items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "";
      };
      var cards = list.map(function (p) {
        var imgs = (p.images || []).map(function (im) {
          return '<figure class="proj-fig"><a href="' + esc(im.src) + '" target="_blank" rel="noopener"><img src="' + esc(im.src) + '" alt="' + esc(im.alt) + '" loading="lazy"></a><figcaption>' + esc(im.cap) + "</figcaption></figure>";
        }).join("");
        var ch = (p.challenges || []).map(function (c) {
          return '<li><strong>' + esc(c.p) + '</strong><span class="muted">How I fixed it: ' + esc(c.f) + "</span></li>";
        }).join("");
        var out = '<article class="card proj" id="proj-' + esc(p.id) + '">' +
          '<div class="proj-top"><div><span class="muted proj-kind">' + esc(p.kind) + '</span><h2>' + esc(p.name) + '</h2></div>' +
          '<div><span class="pill good">' + esc(p.status) + "</span></div></div>" +
          '<p class="proj-sum">' + esc(p.summary) + "</p>" +
          '<div class="proj-tags">' + (p.tags || []).map(function (t) { return '<span class="pill">' + esc(t) + "</span>"; }).join("") + "</div>" +
          '<div class="proj-links">' + (p.links || []).map(link).join("") + "</div>";
        if (imgs) out += '<div class="proj-figs">' + imgs + "</div>";
        out += '<div class="proj-cols"><div><h3>Why I built it</h3><p>' + esc(p.why) + "</p></div>" +
          '<div><h3>What it does</h3>' + ul(p.what || [], "steps") + "</div></div>";
        if (ch) out += '<h3>Challenges and how I overcame them</h3><ul class="proj-ch">' + ch + "</ul>";
        if ((p.results || []).length) out += "<h3>What I tested</h3>" + ul(p.results);
        if ((p.limits || []).length) out += "<h3>Honest limits and next steps</h3>" + ul(p.limits);
        if (p.about) out += '<p class="muted proj-about">' + esc(p.about) + "</p>";
        out += '<p class="muted proj-date">Started ' + fmtDate(p.started) + "</p></article>";
        return out;
      }).join("");
      return head("Projects", "Things I built and published as proof of work. Each one says why I built it, what went wrong and what is still missing.") +
        '<div class="stack">' + (cards || '<div class="card"><p class="muted">No projects yet.</p></div>') + "</div>";
    }
  };

  /* ---------- router ---------- */
  function route() {
    var id = (location.hash || "#overview").slice(1);
    if (!views[id]) id = "overview";
    currentView = id;
    $("#app").className = id === "overview" ? "landing" : "";
    fxStop();
    $("#app").innerHTML = views[id].html();
    if (id !== "overview") document.querySelectorAll("#app .card, #app .table-wrap").forEach(function (e) { e.classList.add("reveal"); });
    if (views[id].after) views[id].after();
    reveal(); countUp();
    document.querySelectorAll("#nav a").forEach(function (a) {
      if (a.dataset.view === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = "RahimSec Career Dashboard";
  }
  window.addEventListener("hashchange", function () { route(); window.scrollTo(0, 0); });
  route();
})();
