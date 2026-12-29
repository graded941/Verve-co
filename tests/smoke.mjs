import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const siteDir = path.join(rootDir, "website");

const prodPages = [
  "index.html",
  "services.html",
  "work.html",
  "process.html",
  "pricing.html",
  "contact.html",
  "privacy.html",
  "terms.html",
];
const allHtml = [...prodPages, "workspace.html", "404.html"];

function testStaticPagesAndAssets() {
  const pageIds = new Map();
  const titles = new Set();
  const descriptions = new Set();

  for (const file of allHtml) {
    const fullPath = path.join(siteDir, file);
    assert.ok(fs.existsSync(fullPath), `Missing HTML file: website/${file}`);
    const html = fs.readFileSync(fullPath, "utf8");
    const ids = new Set();
    for (const match of html.matchAll(/\bid="([^"]+)"/g)) ids.add(match[1]);
    pageIds.set(file, ids);
  }

  for (const file of prodPages) {
    const html = fs.readFileSync(path.join(siteDir, file), "utf8");
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title && !titles.has(title), `Missing or duplicate <title> in ${file}`);
    assert.ok(desc && !descriptions.has(desc), `Missing or duplicate description in ${file}`);
    titles.add(title);
    descriptions.add(desc);

    assert.ok(html.includes('property="og:image"'), `Missing og:image in ${file}`);
    assert.ok(html.includes('name="twitter:image"'), `Missing twitter:image in ${file}`);
    assert.ok(!html.includes("execCommand"), `Unexpected execCommand usage in ${file}`);
    assert.ok(!/\sstyle="/i.test(html), `Unexpected inline style in ${file}`);
  }

  for (const file of allHtml) {
    const html = fs.readFileSync(path.join(siteDir, file), "utf8");
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const target = match[1];
      if (/^(?:mailto:|https?:\/\/)/.test(target)) continue;
      if (target.startsWith("#")) {
        assert.ok(
          pageIds.get(file).has(target.slice(1)),
          `Broken anchor ${target} in website/${file}`
        );
        continue;
      }
      const [rawPath] = target.split("?");
      const [filePart, hash] = rawPath.split("#");
      const cleanPath = filePart.replace(/^\//, "");
      const targetFs = path.join(siteDir, cleanPath);
      assert.ok(fs.existsSync(targetFs), `Missing local asset/link ${target} in website/${file}`);
      if (hash && cleanPath.endsWith(".html")) {
        assert.ok(
          pageIds.get(cleanPath)?.has(hash),
          `Broken cross-page anchor ${target} in website/${file}`
        );
      }
    }

    for (const match of html.matchAll(
      /(?:property="og:image"|name="twitter:image")\s+content="([^"]+)"/g
    )) {
      const imgPath = path.join(siteDir, match[1].replace(/^\//, ""));
      assert.ok(fs.existsSync(imgPath), `Missing social preview image ${match[1]} in ${file}`);
    }
  }

  // Verify CSS url(...) fonts/assets exist on disk
  const css = fs.readFileSync(path.join(siteDir, "styles.css"), "utf8");
  for (const match of css.matchAll(/url\("([^"]+)"\)/g)) {
    const assetPath = path.join(siteDir, match[1]);
    assert.ok(fs.existsSync(assetPath), `Missing CSS asset ${match[1]}`);
  }

  // Verify all 4 concept studies on work.html carry honest non-client labeling
  const workHtml = fs.readFileSync(path.join(siteDir, "work.html"), "utf8");
  const studies = workHtml.match(/<article class="portfolio-study"[\s\S]*?<\/article>/g) || [];
  assert.equal(studies.length, 4, `Expected 4 concept studies on work.html, found ${studies.length}`);
  studies.forEach((study, i) => {
    assert.ok(
      study.includes("Concept study — not client work"),
      `Concept study #${i + 1} missing honest non-client label`
    );
  });

  // Verify PRODUCT.md references website/ and server.js (not stale agency-site)
  const productMd = fs.readFileSync(path.join(siteDir, "PRODUCT.md"), "utf8");
  assert.ok(!productMd.includes("agency-site"), "website/PRODUCT.md still mentions agency-site");
  assert.ok(productMd.includes("website/") && productMd.includes("server.js"));

  // Verify root .gitignore ignores node_modules/
  const gitignorePath = path.join(rootDir, ".gitignore");
  assert.ok(fs.existsSync(gitignorePath), "Missing root .gitignore");
  assert.ok(
    fs.readFileSync(gitignorePath, "utf8").split(/\r?\n/).some((line) => line.trim() === "node_modules/"),
    ".gitignore must ignore node_modules/"
  );

  // Ensure script.js never relies on deprecated execCommand
  const scriptJs = fs.readFileSync(path.join(siteDir, "script.js"), "utf8");
  assert.ok(!scriptJs.includes("execCommand"), "website/script.js must not use document.execCommand");

  // Verify bespoke concept visuals exist on disk
  for (const img of [
    "study-posters.jpg",
    "study-brand.jpg",
    "study-web.jpg",
    "study-video.jpg",
  ]) {
    assert.ok(fs.existsSync(path.join(siteDir, "assets/work", img)), `Missing concept visual assets/work/${img}`);
  }

  // Verify Schema.org JSON-LD blocks parse cleanly
  for (const page of ["index.html", "services.html", "pricing.html"]) {
    const html = fs.readFileSync(path.join(siteDir, page), "utf8");
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(blocks.length >= 1, `Missing JSON-LD block in ${page}`);
    for (const block of blocks) {
      const parsed = JSON.parse(block[1]);
      assert.equal(parsed["@context"], "https://schema.org", `Invalid JSON-LD @context in ${page}`);
    }
  }

  // Verify sitemap.xml template exists and avoids inventing a live public domain
  const sitemapXml = fs.readFileSync(path.join(siteDir, "sitemap.xml"), "utf8");
  assert.ok(sitemapXml.includes("OWNER ACTION BEFORE LAUNCH"));
  assert.ok(sitemapXml.includes("https://YOUR-DOMAIN/contact.html"));

  // Verify Firebase config/blueprint/rules files exist and client module avoids innerHTML
  assert.ok(fs.existsSync(path.join(rootDir, "firebase-blueprint.json")), "Missing firebase-blueprint.json");
  assert.ok(fs.existsSync(path.join(rootDir, "firestore.rules")), "Missing firestore.rules");
  const fbClient = fs.readFileSync(path.join(siteDir, "firebase-contact.js"), "utf8");
  assert.ok(!fbClient.includes("innerHTML"), "website/firebase-contact.js must not use innerHTML");
  assert.ok(fbClient.includes("firestoreDatabaseId"), "firebase-contact.js must pass firestoreDatabaseId");

  // Ensure unconfirmed KES rates remain hidden across production pages
  for (const page of prodPages) {
    const html = fs.readFileSync(path.join(siteDir, page), "utf8");
    for (const forbidden of ["22,000", "35,000", "38,000", "75,000", "120,000–350,000+", "40 / 30 / 30"]) {
      assert.ok(!html.includes(forbidden), `Forbidden unconfirmed rate "${forbidden}" found in ${page}`);
    }
  }

  // Verify Google Workspace module stays memory-only, safe, and free of inline styles
  const wsHtml = fs.readFileSync(path.join(siteDir, "workspace.html"), "utf8");
  assert.ok(!/\sstyle="/i.test(wsHtml), "Unexpected inline style in workspace.html");
  assert.ok(wsHtml.includes("confirm-dialog"), "workspace.html missing confirmation dialog");
  const wsJs = fs.readFileSync(path.join(siteDir, "workspace.js"), "utf8");
  const wsCodeOnly = wsJs.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.ok(!wsCodeOnly.includes("innerHTML"), "website/workspace.js must not use innerHTML");
  assert.ok(!wsCodeOnly.includes("localStorage") && !wsCodeOnly.includes("sessionStorage"), "workspace.js must not persist tokens in web storage");
  assert.ok(!wsCodeOnly.includes("window.confirm") && !wsCodeOnly.includes("window.alert"), "workspace.js must use custom confirmation dialog");
  assert.ok(wsJs.includes("https://www.googleapis.com/auth/calendar.events"), "workspace.js missing Calendar scope");
  assert.ok(wsJs.includes("https://www.googleapis.com/auth/gmail.send"), "workspace.js missing Gmail scope");
  assert.ok(wsHtml.includes("compose-template") && wsHtml.includes("fu-list"), "workspace.html missing templates or follow-up tracker");

  // Ensure public footers do not expose workspace.html links
  for (const page of prodPages) {
    const html = fs.readFileSync(path.join(siteDir, page), "utf8");
    const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
    assert.ok(footerMatch && !footerMatch[0].includes("workspace.html"), `Public footer on ${page} must not link to workspace.html`);
  }

  // Ensure contact.html has public call-slot request form and founder-gated Workspace link
  const contactHtml = fs.readFileSync(path.join(siteDir, "contact.html"), "utf8");
  assert.ok(contactHtml.includes('id="booking-form"') && contactHtml.includes('id="inbox-workspace-link"'));

  // Ensure blueprint and rules include bookingRequests and followUps
  const blueprint = fs.readFileSync(path.join(rootDir, "firebase-blueprint.json"), "utf8");
  const rules = fs.readFileSync(path.join(rootDir, "firestore.rules"), "utf8");
  assert.ok(blueprint.includes("/bookingRequests/") && blueprint.includes("/followUps/"));
  assert.ok(rules.includes("match /bookingRequests/") && rules.includes("match /followUps/"));

  // Verify PWA manifest, separate any/maskable PNG icons, apple-touch-icon, sw.js exclusions, and pwa.js safety
  const manifestPath = path.join(siteDir, "manifest.webmanifest");
  assert.ok(fs.existsSync(manifestPath), "Missing website/manifest.webmanifest");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.id, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.short_name && manifest.short_name.length <= 12, "manifest short_name must be <= 12 chars");
  const has192Any = manifest.icons.some((i) => i.sizes === "192x192" && i.purpose === "any" && i.type === "image/png");
  const has512Any = manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "any" && i.type === "image/png");
  const has512Mask = manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable" && i.type === "image/png");
  assert.ok(has192Any && has512Any && has512Mask, "Manifest must declare separate any (192, 512) and maskable (512) PNG icons");
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(siteDir, icon.src)), `Missing manifest icon ${icon.src}`);
  }
  assert.ok(fs.existsSync(path.join(siteDir, "assets/brand/apple-touch-icon.png")), "Missing apple-touch-icon.png");

  const swJs = fs.readFileSync(path.join(siteDir, "sw.js"), "utf8");
  assert.ok(swJs.includes('"/firebase-applet-config.json"') && swJs.includes('"/workspace.html"'), "sw.js must exclude config & workspace");
  assert.ok(!/PRECACHE_URLS\s*=\s*\[[^\]]*workspace\.html/s.test(swJs), "sw.js must never precache workspace.html");
  assert.ok(!/PRECACHE_URLS\s*=\s*\[[^\]]*firebase-applet-config\.json/s.test(swJs), "sw.js must never precache firebase-applet-config.json");

  const pwaJs = fs.readFileSync(path.join(siteDir, "pwa.js"), "utf8");
  const pwaCodeOnly = pwaJs.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.ok(!pwaCodeOnly.includes("innerHTML"), "website/pwa.js must not use innerHTML");
  assert.ok(pwaJs.includes("beforeinstallprompt") && pwaJs.includes("ios-install-dialog"));

  for (const page of prodPages) {
    const html = fs.readFileSync(path.join(siteDir, page), "utf8");
    assert.ok(html.includes('rel="manifest" href="manifest.webmanifest"'), `Missing manifest link in ${page}`);
    assert.ok(html.includes('id="pwa-install-btn"'), `Missing install button in ${page}`);
    assert.ok(html.includes('src="pwa.js"'), `Missing pwa.js loader in ${page}`);
  }

  // Verify Convert-to-Lead, post-booking confirmation draft, and founder team allowlist manager
  assert.ok(wsJs.includes("Convert to Lead") && wsJs.includes("handleConvertEmailToLead"));
  assert.ok(wsJs.includes("actions.appendChild(trashBtn)"), "workspace.js must keep Trash button wired");
  assert.ok(wsHtml.includes('id="cal-post-create-banner"') && wsJs.includes("lastCreatedMeetingDraft"));
  assert.ok(contactHtml.includes('id="admins-block"') && contactHtml.includes('id="admin-add-form"'));
  assert.ok(fbClient.includes("setupAdminManager") && fbClient.includes("isPrimaryFounder"));

  // Publishing conduct checks: legal links, accessibility baseline, form notices, robots/sitemap
  for (const file of allHtml) {
    const html = fs.readFileSync(path.join(siteDir, file), "utf8");
    assert.ok(html.includes('lang="en-KE"'), `Missing lang="en-KE" in ${file}`);
    assert.ok(html.includes('class="skip-link"'), `Missing skip-link in ${file}`);
    const h1Count = (html.match(/<h1\b/g) || []).length;
    assert.equal(h1Count, 1, `Expected exactly one <h1> in ${file}, found ${h1Count}`);
    const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
    assert.ok(
      footerMatch && footerMatch[0].includes('href="privacy.html"') && footerMatch[0].includes('href="terms.html"'),
      `Footer in ${file} must link to privacy.html and terms.html`
    );
  }
  assert.ok(
    !contactHtml.includes("Remaining pre-launch items"),
    "Internal pre-launch checklist must not be publicly visible on contact.html"
  );
  assert.ok(
    (contactHtml.match(/class="form-privacy-note"/g) || []).length >= 2,
    "Both inquiry and call-slot forms must include a privacy notice"
  );
  const privacyHtml = fs.readFileSync(path.join(siteDir, "privacy.html"), "utf8");
  assert.ok(privacyHtml.includes("Limited Use"), "privacy.html must disclose Google API Limited Use policy");
  const robotsTxt = fs.readFileSync(path.join(siteDir, "robots.txt"), "utf8");
  assert.ok(
    robotsTxt.includes("Disallow: /workspace") && robotsTxt.includes("Disallow: /firebase-applet-config.json"),
    "robots.txt must disallow private Workspace and config JSON"
  );
  assert.ok(
    sitemapXml.includes("privacy.html") && sitemapXml.includes("terms.html"),
    "sitemap.xml must include privacy.html and terms.html"
  );
}

function makeFakeElement(id, initial = {}) {
  const listeners = new Map();
  const attrs = new Map();
  const classes = new Set();
  return {
    id,
    value: initial.value ?? "",
    checked: Boolean(initial.checked),
    hidden: Boolean(initial.hidden),
    textContent: "",
    focused: false,
    selected: false,
    selectionRange: null,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) { classes.delete(c); return false; }
          classes.add(c); return true;
        }
        if (force) classes.add(c); else classes.delete(c);
        return Boolean(force);
      },
      contains: (c) => classes.has(c),
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    async dispatch(type, event = {}) {
      for (const fn of listeners.get(type) || []) await fn(event);
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    focus() { this.focused = true; },
    select() { this.selected = true; },
    setSelectionRange(start, end) { this.selectionRange = [start, end]; },
    querySelectorAll: () => [],
  };
}

async function runContactCopyScenario({ clipboard, isSecureContext, search = "" }) {
  const stageLaunch = makeFakeElement("stage-launch", { value: "Digital Launch Pack", checked: true });
  const stageMonthly = makeFakeElement("stage-monthly", { value: "Monthly support" });
  const stageBlueprint = makeFakeElement("stage-blueprint", { value: "Scoping Blueprint" });
  const business = makeFakeElement("brief-business", { value: "Mwangaza Clinic, Nakuru" });
  const need = makeFakeElement("brief-need", { value: "Need posters and a mobile site." });
  const output = makeFakeElement("brief-output");
  const mailtoBtn = makeFakeElement("mailto-brief");
  const copyBtn = makeFakeElement("copy-brief");
  const shareBtn = makeFakeElement("share-brief", { hidden: true });
  const clearBtn = makeFakeElement("clear-brief");
  const statusEl = makeFakeElement("brief-status");

  const radios = [stageLaunch, stageMonthly, stageBlueprint];
  for (const radio of radios) {
    let isChecked = radio.checked;
    Object.defineProperty(radio, "checked", {
      get: () => isChecked,
      set: (val) => {
        if (val) {
          for (const other of radios) {
            if (other !== radio && other.checked) other.checked = false;
          }
        }
        isChecked = Boolean(val);
      },
    });
  }
  const form = makeFakeElement("brief-form");
  form.querySelector = (sel) => {
    if (sel === 'input[name="stage"]:checked') return radios.find((r) => r.checked) || null;
    if (sel === "#brief-business") return business;
    if (sel === "#brief-need") return need;
    return null;
  };
  form.reset = () => {
    stageLaunch.checked = true;
    stageMonthly.checked = false;
    stageBlueprint.checked = false;
    business.value = "";
    need.value = "";
  };

  const elements = new Map([
    ["brief-form", form],
    ["brief-output", output],
    ["mailto-brief", mailtoBtn],
    ["copy-brief", copyBtn],
    ["share-brief", shareBtn],
    ["clear-brief", clearBtn],
    ["brief-status", statusEl],
    ["stage-launch", stageLaunch],
    ["stage-monthly", stageMonthly],
    ["stage-blueprint", stageBlueprint],
  ]);

  const sandbox = {
    URLSearchParams,
    encodeURIComponent,
    document: {
      documentElement: makeFakeElement("html"),
      getElementById: (id) => elements.get(id) || null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
    },
    window: {
      location: { search },
      scrollY: 0,
      isSecureContext,
      addEventListener: () => {},
      matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    },
    navigator: clipboard ? { clipboard } : {},
  };

  const code = fs.readFileSync(path.join(siteDir, "script.js"), "utf8");
  vm.runInNewContext(code, sandbox, { filename: "website/script.js" });
  await copyBtn.dispatch("click");

  return { output, statusEl, shareBtn, mailtoBtn, business, stageBlueprint };
}

async function testContactCopyAndFinderBehavior() {
  // 1. Clipboard API rejects (failure path) — must NOT claim success and must preserve draft
  const rejected = await runContactCopyScenario({
    clipboard: { writeText: async () => { throw new Error("Denied"); } },
    isSecureContext: true,
  });
  assert.ok(rejected.output.value.includes("Mwangaza Clinic, Nakuru"), "Draft text must be preserved on copy failure");
  assert.ok(rejected.statusEl.textContent.toLowerCase().includes("unavailable"), "Failure path must show manual-copy notice");
  assert.ok(!rejected.statusEl.textContent.toLowerCase().includes("copied locally"), "Failure path must never claim copied");
  assert.equal(rejected.output.selected, true, "Failure path must select draft text for manual copy");
  assert.equal(rejected.shareBtn.hidden, true, "Share button must stay hidden when navigator.share is absent");

  // 2. Insecure context / no Clipboard API — must fall back honestly without throwing
  const unavailable = await runContactCopyScenario({ clipboard: null, isSecureContext: false });
  assert.ok(unavailable.statusEl.textContent.includes("Ctrl+C / Cmd+C"), "Unavailable clipboard must instruct manual copy");
  assert.equal(unavailable.output.focused, true);

  // 3. Clipboard API succeeds — must report copied locally (not sent)
  let copiedText = "";
  const succeeded = await runContactCopyScenario({
    clipboard: { writeText: async (text) => { copiedText = text; } },
    isSecureContext: true,
  });
  assert.equal(copiedText, succeeded.output.value);
  assert.ok(succeeded.statusEl.textContent.includes("not sent"), "Copy success status must clarify notes were not sent");

  // 4. Query-param handoff from Starting Point Finder (?stage=blueprint) pre-selects blueprint radio
  const preset = await runContactCopyScenario({
    clipboard: null,
    isSecureContext: false,
    search: "?stage=blueprint",
  });
  assert.equal(preset.stageBlueprint.checked, true, "?stage=blueprint must pre-select Software blueprint option");
  assert.ok(preset.output.value.includes("Scoping Blueprint"));
  assert.ok(preset.mailtoBtn.getAttribute("href").startsWith("mailto:verve.n.co.ke@gmail.com?"));
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
  });
}

async function waitForServer(url, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status > 0) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 60));
  }
  throw new Error(`Timed out waiting for Express server at ${url}`);
}

async function testExpressRoutes() {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const proc = spawn(process.execPath, [path.join(rootDir, "server.js")], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(port) },
    stdio: "ignore",
  });

  try {
    await waitForServer(baseUrl);
    const okRoutes = [
      "/",
      "/services",
      "/work",
      "/process",
      "/pricing",
      "/contact",
      "/privacy",
      "/terms",
      "/workspace",
      "/index.html",
      "/services.html",
      "/work.html",
      "/process.html",
      "/pricing.html",
      "/contact.html",
      "/privacy.html",
      "/terms.html",
      "/workspace.html",
      "/styles.css",
      "/script.js",
      "/firebase-contact.js",
      "/workspace.js",
      "/firebase-applet-config.json",
      "/robots.txt",
      "/sitemap.xml",
      "/assets/brand/verve-logo.png",
      "/assets/brand/verve-share.jpg",
      "/assets/brand/pwa-192x192.png",
      "/assets/brand/pwa-512x512.png",
      "/assets/brand/pwa-maskable-512x512.png",
      "/assets/brand/apple-touch-icon.png",
      "/manifest.webmanifest",
      "/sw.js",
      "/pwa.js",
      "/assets/work/study-posters.jpg",
      "/assets/work/study-brand.jpg",
      "/assets/work/study-web.jpg",
      "/assets/work/study-video.jpg",
      "/assets/fonts/fraunces-regular.ttf",
      "/assets/fonts/fraunces-semibold.ttf",
      "/assets/fonts/dm-sans-regular.ttf",
      "/assets/fonts/dm-sans-bold.ttf",
    ];
    for (const route of okRoutes) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
      if (route === "/") {
        assert.equal(res.headers.get("x-content-type-options"), "nosniff");
        assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
        assert.equal(res.headers.get("cross-origin-opener-policy"), "same-origin-allow-popups");
        assert.ok(res.headers.get("permissions-policy"));
        assert.equal(res.headers.get("x-frame-options"), null, "Do not send X-Frame-Options (breaks iframe preview)");
      }
      if (route === "/manifest.webmanifest") {
        const ct = res.headers.get("content-type") || "";
        assert.ok(ct.includes("application/manifest+json"), `Expected manifest MIME type, got ${ct}`);
      }
    }

    const notFoundHtml = await fetch(`${baseUrl}/missing-page`, {
      headers: { Accept: "text/html" },
    });
    assert.equal(notFoundHtml.status, 404, "Expected 404 for /missing-page");
    assert.ok((await notFoundHtml.text()).includes("Page not found"));

    for (const blocked of [
      "/founder/website-notes/facts.md",
      "/DESIGN.md",
      "/PRODUCT.md",
      "/.impeccable/config.json",
      "/server.js",
      "/firestore.rules",
      "/missing-asset.png",
    ]) {
      const res = await fetch(`${baseUrl}${blocked}`);
      assert.equal(res.status, 404, `Expected 404 for ${blocked}, got ${res.status}`);
    }
  } finally {
    proc.kill("SIGTERM");
  }
}

await (async () => {
  testStaticPagesAndAssets();
  await testContactCopyAndFinderBehavior();
  await testExpressRoutes();
  console.log("Smoke tests passed (static assets, concept studies, clipboard fallback, finder handoff, Express routes).");
})();
