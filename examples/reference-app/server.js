// A deliberately small, deliberately non-Rails reference app.
//
// Built to test Phase 2 of the genericization plan: does the bin/design audit suite's "swap the
// adapter and the audit runs unmodified" claim actually hold against a different stack? Node's
// core `http` module only -- no framework, no ORM, no template engine, no Devise-shaped sign-in
// form, no Tailwind class vocabulary borrowed from design.md. If an audit's assertions turn out to
// only make sense against Human Essentials' own markup, this app is built to surface that plainly
// rather than accidentally passing by resembling it.
//
// Not a demo of the design system. A test fixture for the audit tooling.
const http = require("http");

const PORT = process.env.PORT || 4100;

const USERS = {
  "member@example.org": { password: "letmein", role: "member" },
  "admin@example.org": { password: "letmein", role: "admin" }
};

function parseCookies(req) {
  const header = req.headers.cookie || "";
  return Object.fromEntries(
    header.split(";").map((p) => p.trim()).filter(Boolean).map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i), decodeURIComponent(p.slice(i + 1))];
    })
  );
}

function parseBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => { data += chunk; });
    req.on("end", () => {
      resolve(Object.fromEntries(new URLSearchParams(data)));
    });
  });
}

function layout(role, title, body) {
  // The item for the page being shown says so (aria-current), so the navigation always tells the person where they are.
  const here = (path, label) => `<a href="${path}"${title === label ? ' aria-current="page"' : ""}>${label}</a>`;
  const nav = role
    ? `<nav aria-label="Primary">
         ${here("/dashboard", "Dashboard")}
         ${here("/settings", "Settings")}
         ${role === "admin" ? here("/admin", "Admin") : ""}
         <a href="/sign-out">Sign out</a>
       </nav>`
    : "";
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${title}</title>
<style>
  body { font-family: sans-serif; margin: 0; }
  a:focus, button:focus { outline: 2px solid #2563eb; outline-offset: 2px; }
  /* The header stays at the top as the page scrolls, about 45px of a 360px landscape phone (RSP-010), and scroll-padding keeps a focused control from sitting under it (WCAG 2.4.11). */
  html { scroll-padding-top: 56px; }
  .app-header { display: flex; justify-content: space-between; padding: 8px 16px; border-bottom: 1px solid #ddd; position: sticky; top: 0; background: #fff; z-index: 10; }
  .layout { display: flex; min-height: 100vh; }
  .sidebar { width: 200px; padding: 16px; border-right: 1px solid #ddd; }
  .sidebar a { display: block; padding: 6px 0; }
  main { flex: 1; min-width: 0; padding: 24px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #eee; }
  /* WCAG 2.5.8: a control is 24px tall at least, and a checkbox and its label are one target (RSP-004). */
  input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select { min-height: 28px; box-sizing: border-box; }
  input[type=checkbox] + label, input[type=radio] + label { display: inline-block; padding: 4px 0; }
  .icon-btn { width: 28px; height: 28px; border: 1px solid #ccc; background: #fff; cursor: pointer; }
  /* wrap: at 320px in Firefox and in WebKit on Linux (wider fallback font) the title and the two buttons did not fit on one line and the page scrolled sideways by 8px (RSP-002). */
  .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; }
  .btn { display: inline-block; padding: 8px 14px; border: 1px solid #888; background: #fff; color: #111; text-decoration: none; border-radius: 6px; }
  .btn-primary { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
  @media (max-width: 600px) { .layout { display: block; } .sidebar { width: auto; border-right: 0; } }
  /* A name is cut with an ellipsis at 14rem, so a long one says it was cut (RSP-011); the clipped-text audit has a box to read. */
  .title { display: block; max-width: 14rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pin { position: sticky; left: 0; background: #fff; width: 1%; min-width: 140px; white-space: nowrap; }
  .scroll { overflow-x: auto; scroll-padding-left: 170px; }
  .scroll table { min-width: 2000px; }
  @media print { .app-header, .sidebar, .skip-link { display: none; } }
  .reveal { margin-left: 16px; padding-left: 4px; border-left: 2px solid #ddd; }
</style>
</head>
<body>
<a href="#main" class="skip-link">Skip to content</a>
${role ? '<header class="app-header"><span>Reference app</span> <span>Example Org</span></header>' : ""}
<div class="layout">
  <div class="sidebar">${nav}</div>
  <main id="main">${body}</main>
</div>
</body>
</html>`;
}

function signInPage(error) {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Sign in</title></head>
<body>
  <main>
    <h1>Sign in</h1>
    ${error ? `<p role="alert">${error}</p>` : ""}
    <form method="post" action="/sign-in">
      <label for="identifier">Email</label>
      <input id="identifier" name="identifier" type="email" autocomplete="username">
      <label for="secret">Password</label>
      <input id="secret" name="secret" type="password" autocomplete="current-password">
      <button type="submit">Sign in</button>
    </form>
  </main>
</body>
</html>`;
}

const ITEMS = [
  { name: "First item", status: "Active" },
  { name: "Second item", status: "Active" },
  { name: "Third item", status: "Archived" }
];

// The list the person is looking at: filtered by ?status=, ordered by ?sort= (name, status, or either with a leading
// "-" to reverse). Paging is separate (see dashboardPage) so the export can use the whole of what this returns.
function dashboardItems(q) {
  const key = (q.sort || "").replace(/^-/, "");
  const items = ITEMS.filter((r) => (!q.status || r.status === q.status) && (!q.q || r.name.toLowerCase().includes(q.q.toLowerCase())));
  if (key === "name" || key === "status") {
    items.sort((a, b) => a[key].localeCompare(b[key]) * (q.sort[0] === "-" ? -1 : 1));
  }
  return items;
}

function dashboardCsv(q) {
  return "Name,Status\n" + dashboardItems(q).map((r) => `${r.name},${r.status}`).join("\n") + "\n";
}

function dashboardPage(role, q = {}) {
  const all = dashboardItems(q);
  const per = Number(q.per) || 25, pageNo = Number(q.page) || 1;
  const rows = all.slice((pageNo - 1) * per, pageNo * per);
  const keep = (extra) => new URLSearchParams(Object.entries({ status: q.status, q: q.q, sort: q.sort, live: q.live, ...extra }).filter(([, v]) => v)).toString();
  const head = (key, label) => {
    const on = (q.sort || "").replace(/^-/, "") === key;
    const dir = on ? (q.sort[0] === "-" ? "descending" : "ascending") : null;
    return `<th scope="col"${dir ? ` aria-sort="${dir}"` : ""}><a href="/dashboard?${keep({ sort: on && dir === "ascending" ? "-" + key : key, page: "" })}">${label}</a></th>`;
  };
  const first = all.length ? (pageNo - 1) * per + 1 : 0, last = Math.min(all.length, pageNo * per);
  // ?select=1 adds a checkbox column (a batch of rows); ?columns=many adds eight columns and pins Name, in a scroll region.
  const selectOn = q.select === "1", many = q.columns === "many", live = q.live === "1";
  const EXTRA = ["Owner", "Region", "Created", "Updated", "Priority", "Category", "Size", "Notes"];
  const extraHead = many ? EXTRA.map((c) => `<th scope="col">${c}</th>`).join("") : "";
  const extraCells = (r) => many ? EXTRA.map((c, i) => `<td>${i === 1 || i === 4 ? `<a href="#${c.toLowerCase()}-${r.name.split(" ")[0].toLowerCase()}">${c} for ${r.name}</a>` : "&ndash;"}</td>`).join("") : "";
  const pin = many ? ' class="pin"' : "";
  const tableRows = rows.map((r) => `
    <tr>
      ${selectOn ? `<td><input type="checkbox" aria-label="Select ${r.name}"></td>` : ""}
      <td${pin}><span class="title">${r.name}</span></td>
      <td>${r.status}</td>
      ${extraCells(r)}
      <td>
        <button class="icon-btn" data-tooltip="Edit ${r.name}" aria-label="Edit ${r.name}">&#9998;</button>
        <button class="icon-btn" aria-haspopup="dialog" aria-controls="confirm" data-confirm="Delete ${r.name}? This cannot be undone." data-tooltip="Delete ${r.name}" aria-label="Delete ${r.name}">&#10005;</button>
      </td>
    </tr>`).join("");
  return layout(role, "Dashboard", `
    <div class="head">
      <h1>Dashboard</h1>
      <div data-page-header="actions">
        <a class="btn btn-secondary" href="/addresses/new">Add address</a>
        <a class="btn btn-primary" href="/projects/new">New project</a>
      </div>
    </div>
    ${live ? `<form id="filters" method="get" action="/dashboard">
      <input type="hidden" name="live" value="1">
      <label for="f-status">Status</label>
      <select id="f-status" name="status"><option value="">All</option><option${q.status === "Active" ? " selected" : ""}>Active</option><option${q.status === "Archived" ? " selected" : ""}>Archived</option></select>
      <label for="f-q">Search</label>
      <input id="f-q" name="q" type="search" value="${esc(q.q || "")}">
    </form>
    <p id="live-count" role="status">${all.length} items</p>` : ""}
    ${live ? "" : `<p>Showing ${first}\u2013${last} of ${all.length} items</p>`}
    <p><a id="export" href="/dashboard.csv${keep({}) ? "?" + keep({}) : ""}" download>Export CSV</a></p>
    ${selectOn ? '<p id="count" role="status"></p>' : ""}
    ${live ? `<div id="results"><p>Showing ${first}\u2013${last} of ${all.length} items</p>` : ""}
    ${many ? '<div class="scroll" role="region" aria-label="Items, scrollable" tabindex="0">' : ""}
    <table>
      <caption class="sr-only">Items</caption>
      <thead><tr>${selectOn ? '<th scope="col"><input type="checkbox" aria-label="Select all items"></th>' : ""}${head("name", "Name").replace("<th ", many ? '<th class="pin" ' : "<th ")}${head("status", "Status")}${extraHead}<th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
    ${many ? "</div>" : ""}
    ${live ? `</div>
    <script>
      // The list updates in place: the status, the export link and the address follow, and the controls stay where they are.
      const f = document.getElementById("filters"), box = document.getElementById("results"), count = document.getElementById("live-count"), exp = document.getElementById("export");
      let timer;
      async function update() {
        const params = new URLSearchParams(new FormData(f));
        const html = await (await fetch("/dashboard?" + params)).text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        box.innerHTML = doc.getElementById("results").innerHTML;
        count.textContent = doc.getElementById("live-count").textContent;
        history.replaceState(null, "", "/dashboard?" + params);
        exp.href = "/dashboard.csv?" + params;
      }
      f.status.addEventListener("change", update);
      f.q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(update, 300); });
    </script>` : ""}
    ${selectOn ? `<script>
      const boxes = [...document.querySelectorAll("tbody input")], all = document.querySelector("thead input"), count = document.getElementById("count");
      let last = null;
      function sync() {
        const n = boxes.filter((b) => b.checked).length;
        all.checked = n === boxes.length; all.indeterminate = n > 0 && n < boxes.length;
        count.textContent = n ? n + " selected" : "";
      }
      // Firefox sends the click that Space makes with shiftKey false even while Shift is held (measured 2026-12-11), so Shift is also tracked from the keys.
      let shiftDown = false;
      addEventListener("keydown", (e) => { if (e.key === "Shift") shiftDown = true; }, true);
      addEventListener("keyup", (e) => { if (e.key === "Shift") shiftDown = false; }, true);
      boxes.forEach((b, i) => b.addEventListener("click", (e) => {
        if ((e.shiftKey || shiftDown) && last !== null) for (let k = Math.min(last, i); k <= Math.max(last, i); k++) boxes[k].checked = b.checked;
        last = i; sync();
      }));
      all.addEventListener("click", () => { boxes.forEach((b) => { b.checked = all.checked; }); sync(); });
    </script>` : ""}
    <dialog id="confirm" aria-labelledby="confirm-title">
      <h2 id="confirm-title">Delete this item?</h2>
      <p id="confirm-message"></p>
      <button type="button" id="confirm-yes">Delete</button>
      <button type="button" id="confirm-no">Cancel</button>
    </dialog>
    <script>
      // A control that carries data-confirm asks in the app's own dialog, never the browser's confirm().
      const dialog = document.getElementById("confirm");
      document.addEventListener("click", (e) => {
        const trigger = e.target.closest("[data-confirm]");
        if (!trigger) return;
        e.preventDefault();
        document.getElementById("confirm-message").textContent = trigger.dataset.confirm;
        dialog.showModal();
      });
      document.getElementById("confirm-no").addEventListener("click", () => dialog.close());
      document.getElementById("confirm-yes").addEventListener("click", () => dialog.close());
    </script>
  `);
}

function settingsPage(role) {
  return layout(role, "Settings", `
    <h1>Settings</h1>
    <form>
      <fieldset>
        <legend>Notifications</legend>
        <input type="checkbox" id="notify" aria-controls="notify-panel">
        <label for="notify">Notify me by email</label>
        <div id="notify-panel" class="reveal">
          <label for="notify-email">Notification email</label>
          <input id="notify-email" type="email">
        </div>
      </fieldset>
    </form>
    <!-- Deliberate copy-quality violations -- a positive control for bin/design/copy-audit.js,
         same purpose as this file's icon buttons for tooltip-audit.js. Not a style mistake to
         someday "fix"; removing it would just make the live-crawl proof untested again. -->
    <p>Please contact support if you need help. <a href="/help">Click here</a> to learn more.</p>`);
}

// A record's details: a label and its value, an unfilled one shown as a dash, a link where the value can be added (PAT-068, 069).
function projectDetailPage(role) {
  return layout(role, "Project", `
    <h1>Project</h1>
    <dl>
      <dt>Name</dt><dd>Spring drive</dd>
      <dt>Owner</dt><dd>Sam Rivera</dd>
      <dt>Notes</dt><dd>&mdash;</dd>
      <dt>Budget</dt><dd><a href="/projects/new">Add a budget</a></dd>
    </dl>`);
}

function adminPage(role) {
  return layout(role, "Admin", `
    <h1>Admin</h1>
    <p>Administrative settings.</p>
    <button class="icon-btn">&#9881;</button>
  `);
}

// A form with server-side validation, for bin/design/form-flow-audit.js. It is served but deliberately
// not listed in ROUTES: ROUTES feeds every audit's list of screens, and adding a screen there would change
// the measured counts the other audits' documented outcomes quote ("3 screens"). The adapter lists it in
// FORM_PAGES instead, the way a modal is listed in MODALS: a form is not always a route.
const esc = (v) => String(v || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const PROJECT_FIELDS = [
  { name: "name", label: "Project name", required: true, message: "Enter a project name" },
  { name: "due", label: "Due date", required: true, message: "Enter a due date" },
  { name: "notes", label: "Notes", required: false }
];

// Two repeated rows, each a fieldset whose legend names it, so the same control names ("Task name", "Remove")
// can be told apart (PAT-021).
const taskRow = (n, values) => `<fieldset><legend>Task ${n}</legend>
        <label for="task${n}">Task name</label> <input id="task${n}" name="task${n}" type="text" value="${esc(values["task" + n])}"> <button type="button">Remove</button></fieldset>`;

function projectPage(role, values = {}, errors = []) {
  const summary = errors.length
    ? `<div role="alert" tabindex="-1"><h2>There is a problem</h2><ul>${errors.map((f) => `<li><a href="#${f.name}">${f.message}</a></li>`).join("")}</ul></div>`
    : "";
  const fields = PROJECT_FIELDS.map((f) => {
    const bad = errors.includes(f);
    return `<div>
      <label for="${f.name}">${f.label}${f.required ? ' <abbr title="required">*</abbr>' : " (optional)"}</label>
      ${bad ? `<p id="${f.name}-error">${f.message}</p>` : ""}
      <input id="${f.name}" name="${f.name}" type="text"${f.required ? ' aria-required="true"' : ""}${bad ? ` aria-invalid="true" aria-describedby="${f.name}-error"` : ""} value="${esc(values[f.name])}">
    </div>`;
  }).join("");
  return layout(role, "New project", `
    <h1>New project</h1>
    ${summary}
    <form method="post" action="/projects" novalidate>
      ${fields}
      ${taskRow(1, values)}
      ${taskRow(2, values)}
      <fieldset>
        <legend>Visibility</legend>
        <label><input type="radio" name="visibility" value="team" checked> Team</label>
        <label><input type="radio" name="visibility" value="public"> Public</label>
      </fieldset>
      <div><button type="submit">Save</button> <a href="/dashboard">Cancel</a></div>
    </form>`);
}

// An address form, for bin/design/address-audit.js. Like the project form it is served but not in ROUTES (see
// above); the adapter lists it in ADDRESS_PAGES. It is the member's own shipping address, so each part carries
// the autocomplete token a browser fills it from. The postal code is a ZIP: text, with the numeric keypad.
function addressPage(role) {
  return layout(role, "Shipping address", `
    <h1>Shipping address</h1>
    <form method="post" action="/addresses" novalidate>
      <div><label for="street">Street address</label> <input id="street" name="street" type="text" autocomplete="address-line1"></div>
      <div><label for="city">City</label> <input id="city" name="city" type="text" autocomplete="address-level2"></div>
      <div><label for="state">State</label> <input id="state" name="state" type="text" autocomplete="address-level1"></div>
      <div><label for="zip">ZIP code</label> <input id="zip" name="zip" type="text" inputmode="numeric" autocomplete="postal-code"></div>
      <div><button type="submit">Save</button> <a href="/dashboard">Cancel</a></div>
    </form>`);
}

const ROUTES = [
  { path: "/sign-in", controller: "sessions", action: "new", method: "GET", auth: false },
  { path: "/sign-in", controller: "sessions", action: "create", method: "POST", auth: false },
  { path: "/sign-out", controller: "sessions", action: "destroy", method: "GET", auth: false },
  { path: "/dashboard", controller: "dashboard", action: "index", method: "GET", auth: "any" },
  { path: "/settings", controller: "settings", action: "edit", method: "GET", auth: "any" },
  { path: "/admin", controller: "admin", action: "index", method: "GET", auth: "admin" }
];

module.exports.ROUTES = ROUTES;

if (require.main === module) {
  const server = http.createServer(async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, `http://${req.headers.host}`);
    const query = Object.fromEntries(searchParams);
    const cookies = parseCookies(req);
    const role = cookies.session && USERS[cookies.session] ? USERS[cookies.session].role : null;
    const identity = cookies.session;

    const route = ROUTES.find((r) => r.path === pathname && r.method === req.method);

    if (pathname === "/sign-in" && req.method === "POST") {
      const body = await parseBody(req);
      const user = USERS[body.identifier];
      if (user && user.password === body.secret) {
        res.writeHead(302, {
          "Set-Cookie": `session=${encodeURIComponent(body.identifier)}; Path=/`,
          Location: "/dashboard"
        });
        return res.end();
      }
      res.writeHead(200, { "Content-Type": "text/html" });
      return res.end(signInPage("Incorrect email or password"));
    }

    if (pathname === "/addresses/new" && req.method === "GET") {
      if (!identity) { res.writeHead(302, { Location: "/sign-in" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/html" });
      return res.end(addressPage(role));
    }
    if (pathname === "/projects/new" && req.method === "GET" || pathname === "/projects" && req.method === "POST") {
      if (!identity) { res.writeHead(302, { Location: "/sign-in" }); return res.end(); }
      const values = req.method === "POST" ? await parseBody(req) : {};
      const errors = req.method === "POST" ? PROJECT_FIELDS.filter((f) => f.required && !(values[f.name] || "").trim()) : [];
      if (req.method === "POST" && !errors.length) { res.writeHead(302, { Location: "/dashboard" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/html" });
      return res.end(projectPage(role, values, errors));
    }

    // A retired page: its address still answers, with a permanent redirect to the page that replaced it (PAT-064).
    if (pathname === "/reports/summary" && req.method === "GET") {
      res.writeHead(301, { Location: "/dashboard" });
      return res.end();
    }
    if (pathname === "/projects/1" && req.method === "GET") {
      if (!identity) { res.writeHead(302, { Location: "/sign-in" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/html" });
      return res.end(projectDetailPage(role));
    }

    if (pathname === "/dashboard.csv" && req.method === "GET") {
      if (!identity) { res.writeHead(302, { Location: "/sign-in" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/csv" });
      return res.end(dashboardCsv(query));
    }

    if (pathname === "/sign-out") {
      res.writeHead(302, { "Set-Cookie": "session=; Path=/; Max-Age=0", Location: "/sign-in" });
      return res.end();
    }

    if (!route) {
      res.writeHead(404, { "Content-Type": "text/html" });
      return res.end("<h1>404</h1>");
    }

    if (route.auth === "any" && !identity) {
      res.writeHead(302, { Location: "/sign-in" });
      return res.end();
    }
    if (route.auth === "admin" && role !== "admin") {
      res.writeHead(role ? 403 : 302, role ? {} : { Location: "/sign-in" });
      return res.end(role ? "<h1>403</h1>" : "");
    }

    res.writeHead(200, { "Content-Type": "text/html" });
    if (pathname === "/sign-in") return res.end(signInPage());
    if (pathname === "/dashboard") return res.end(dashboardPage(role, query));
    if (pathname === "/settings") return res.end(settingsPage(role));
    if (pathname === "/admin") return res.end(adminPage(role));
    res.end("<h1>404</h1>");
  });

  server.listen(PORT, () => {
    console.log(`reference-app listening on http://127.0.0.1:${PORT}`);
  });
}
