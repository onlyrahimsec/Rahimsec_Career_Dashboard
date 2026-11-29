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

  function head(title, sub, actionsHtml) {
    return '<div class="page-head"><div><h1>' + esc(title) + "</h1>" + (sub ? '<p class="sub">' + sub + "</p>" : "") +
      "</div><div>" + (actionsHtml || "") + "</div></div>";
  }
  function privateBanner() {
    return storageOk
      ? '<div class="banner">Private page. What you enter here is saved only in this browser and is never part of the public site. Use Export backup to keep a copy.</div>'
      : '<div class="banner warn">This browser is blocking local storage, so changes will not be kept. Export a backup before leaving.</div>';
  }

  /* Overview */
  views.overview = {
    html: function () {
      var p = CD.profile || {}, day = dayNumber();
      var apps = store.applications;
      var open = apps.filter(function (a) { return OPEN_STATUS.indexOf(a.status) !== -1; });
      var interviews = apps.filter(function (a) { return a.status === "Interview" || a.status === "Offer"; });
      var dueApps = open.filter(function (a) { return isDue(a.followUp, a.status); });
      var dueContacts = store.contacts.filter(function (c) { return c.nextFollowUp && c.nextFollowUp <= todayISO() && c.status !== "Referred me"; });
      var checked = allCompanies().filter(function (c) { return c.st.status && c.st.status !== "Not started"; }).length;
      var latest = (CD.log || []).slice().sort(function (a, b) { return b.day - a.day; })[0];
      var links = (p.links || []).map(function (l) { return link(l.url, l.label); }).join(" · ");

      var dueList = dueApps.map(function (a) {
        return '<li><span class="l"><a href="#tracker">' + esc(a.company) + '</a> <span class="muted">' + esc(a.role) + '</span></span><span class="due date">' + fmtDate(a.followUp) + "</span></li>";
      }).concat(dueContacts.map(function (c) {
        return '<li><span class="l"><a href="#contacts">' + esc(c.name) + '</a> <span class="muted">' + esc(c.company) + '</span></span><span class="due date">' + fmtDate(c.nextFollowUp) + "</span></li>";
      })).join("");

      return head(p.name || "Career dashboard", esc(p.headline || "") + "<br>" + esc(p.summary || "") + (links ? "<br>" + links : "")) +
        '<div class="grid cols-4" style="margin-bottom:14px">' +
        '<div class="card stat"><div class="num">Day ' + day + '<span class="muted" style="font-size:16px">/90</span></div><div class="lbl">' + esc(p.challenge || "90-day challenge") + '</div><div class="bar"><i style="width:' + Math.round(day / 90 * 100) + '%"></i></div></div>' +
        '<div class="card stat"><div class="num">' + apps.length + '</div><div class="lbl">Applications sent (' + open.length + ' open)</div></div>' +
        '<div class="card stat"><div class="num">' + interviews.length + '</div><div class="lbl">Interviews and offers</div></div>' +
        '<div class="card stat"><div class="num">' + checked + '<span class="muted" style="font-size:16px">/' + allCompanies().length + '</span></div><div class="lbl">Companies checked</div></div></div>' +
        '<div class="grid cols-2">' +
        '<div class="card"><h2>Follow-ups due</h2>' + (dueList ? '<ul class="list">' + dueList + "</ul>" : '<p class="muted">Nothing due. Follow-up dates appear here once they pass.</p>') + "</div>" +
        '<div class="card"><h2>Latest log entry</h2>' + (latest ? '<p><strong>Day ' + latest.day + " · " + esc(latest.title) + '</strong><br><span class="muted">' + fmtDate(latest.date) + "</span></p><ul>" +
          latest.did.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + '</ul><p class="muted">Next: ' + esc(latest.next) + "</p>" : '<p class="muted">No entries yet.</p>') + "</div>" +
        '<div class="card"><h2>Goals</h2><ul>' + (CD.goals || []).map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul></div>" +
        '<div class="card"><h2>Certificates</h2><ul class="list">' + (CD.certs || []).map(function (c) {
          return '<li><span class="l">' + esc(c.name) + (c.issuer ? ' <span class="muted">' + esc(c.issuer) + "</span>" : "") + '</span><span class="muted date">' + esc(c.date) + "</span></li>";
        }).join("") + "</ul></div></div>";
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
  $("#btn-theme").onclick = function () {
    var cur = document.documentElement.dataset.theme;
    var dark = cur ? cur === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    var next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (err) {}
  };

  /* ---------- router ---------- */
  function route() {
    var id = (location.hash || "#overview").slice(1);
    if (!views[id]) id = "overview";
    $("#app").innerHTML = views[id].html();
    if (views[id].after) views[id].after();
    document.querySelectorAll("#nav a").forEach(function (a) {
      if (a.dataset.view === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = "Rahimsec Career Dashboard";
  }
  window.addEventListener("hashchange", function () { route(); window.scrollTo(0, 0); });
  route();
})();
