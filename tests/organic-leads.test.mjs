import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const site = "https://www.mukundmgmrealty.com";
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const script = read("public/organic-leads.js");

// Exercise the real browser, form and route code with no network, SDK or live writes.
function moduleUnderTest(file, imports = {}, globals = {}) {
  const exports = {};
  const js = ts.transpileModule(read("src/" + file + ".ts"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(js, {
    exports, require(name) { assert.ok(name in imports, name); return imports[name]; },
    URL, Request, Headers, Response, crypto, AbortSignal, ...globals,
  });
  return exports;
}
const paths = moduleUnderTest("lib/site-paths");
const points = moduleUnderTest("lib/lead-events", { "./site-paths": paths });
const ga = moduleUnderTest("lib/ga4", { "./lead-events": points });
const spam = moduleUnderTest("utils/antiSpam");

function browser({ url = site + "/rudraksh", referrer = "", navigator = {}, hidden = false, store = new Map() } = {}) {
  const scripts = [], listeners = {}, calls = [];
  const window = { addEventListener(type, fn) { listeners[type] = fn; } };
  const location = new URL(url);
  const document = {
    referrer, hidden, currentScript: { dataset: { pages: paths.INDEXABLE_PATHS.join(",") } },
    addEventListener(type, fn) { listeners[type] = fn; },
    createElement() { return {}; }, head: { appendChild(s) { scripts.push(s); } },
  };
  const sessionStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
  const fetch = async (path, options) => {
    calls.push({ path, ...options });
    return new Response(null, { status: 204 });
  };
  vm.runInNewContext(script, { fetch, window, location, URL, URLSearchParams, navigator, document, sessionStorage, performance });
  return { window, document, calls, listeners, scripts, location, store, entry: () => window.mukundLeads?.touch(),
    click: href => listeners.click({ target: { closest: () => new URL(href) } }),
    events: () => calls.map(({ path, headers, method }) =>
      ga.siteEvent(new Request(site + path, { method, headers: { ...headers, Origin: site } }))) };
}

test("attribute only known search origins or explicit organic search tags", () => {
  for (const [host, query, expected] of [
    ["www.google.co.in", "", "organic"], ["www.bing.com", "", "organic"],
    ["google.com.example.org", "", "referral"], ["mail.google.com", "", "referral"],
    ["google.com", "?utm_medium=cpc", "paid"], ["google.com", "?gclid=123", "paid"],
    ["google.com", "?utm_medium=organic&utm_source=google&wbraid=x", "paid"],
    ["", "?utm_source=google&utm_medium=organic", "organic"],
    ["", "?utm_source=chatgpt.com", "campaign"], ["", "", "direct"],
  ]) {
    const b = browser({ url: site + "/" + query, referrer: host && "https://" + host });
    assert.equal(b.entry().channel, expected, host + query);
    assert.equal(b.scripts.length, 0);
  }
});
test("keep first landing across internal pages, expire and override with a new campaign", () => {
  const b = browser({ referrer: "https://google.com" });
  const options = { store: b.store, url: site + "/contact", referrer: site + "/projects" };
  const next = browser(options);
  assert.equal(next.entry().landing, "/rudraksh");
  assert.equal(next.entry().engine, "google");
  assert.equal(browser({ ...options, url: site + "/contact?msclkid=abc" }).entry().channel, "paid");
  for (const [k, v] of b.store) b.store.set(k, JSON.stringify({ ...JSON.parse(v), time: 1 }));
  assert.equal(browser(options).entry().channel, "direct");
});
test("no measurement on previews or with privacy signals, tolerate blocked storage", () => {
  for (const options of [{ url: "https://preview.example/" }, { navigator: { globalPrivacyControl: true } },
    { navigator: { doNotTrack: "1" } }]) assert.equal(browser(options).entry(), undefined);
  assert.equal(browser({ store: null, referrer: site }).entry().channel, "direct");
  assert.equal(points.leadPoint(new Request(site), "general"), undefined);
  for (const header of ["Sec-GPC", "DNT"]) {
    const req = new Request(site, { headers: { [header]: "1", "X-Lead-Channel": "direct" } });
    assert.equal(points.leadPoint(req, "general"), undefined);
  }
});
test("phone and WhatsApp intent are distinct from leads, and never send contact details", () => {
  const b = browser({ url: site + "/careers/private?email=private", referrer: "https://google.com/?q=private" });
  for (const url of ["tel:private", "https://wa.me/private", "https://wa.me.example/private"]) b.click(url);
  assert.deepEqual(b.events().map(e => e.name), ["page_view", "phone_click", "whatsapp_click"]);
  assert.equal(b.scripts.length, 0);
  assert.equal(b.events()[0].params.landing_page, "/careers");
  assert.doesNotMatch(JSON.stringify([b.calls, [...b.store]]), /private/);
  for (const { path, credentials, referrerPolicy, body } of b.calls) {
    assert.deepEqual([path, credentials, referrerPolicy, body], ["/api/analytics", "omit", "no-referrer", undefined]);
  }
});
test("untrusted attribution headers cannot put arbitrary values into Cloudflare", () => {
  const req = new Request(site, { headers: {
    "X-Lead-Channel": "organic", "X-Lead-Engine": "private", "X-Lead-Landing": "/contact?private",
  } });
  assert.deepEqual([...points.leadPoint(req, "general").blobs], ["general", "unknown", "other", "/other"]);
});

async function submit({ type = "general", floor = false, status = 201, payload = { id: "private" },
                        failAnalytics = false, filtered = false, failDb = false } = {}) {
  const b = browser({ referrer: "https://www.google.com", url: site + "/kedar?email=private" });
  b.location.pathname = "/contact";
  const writes = [], forwarded = [], db = [];
  const LEAD_EVENTS = { writeDataPoint(point) {
    if (failAnalytics) throw Error("binding unavailable");
    writes.push(point);
  } };
  const events = [];
  const { POST } = moduleUnderTest("app/api/enquiries/[type]/route", {
    "@opennextjs/cloudflare": { getCloudflareContext: () => ({ env: { LEAD_EVENTS } }) },
    "next/server": { NextResponse: Response }, "@/utils/errorMessage": { errorMessage: () => "Failed" },
    "@/utils/antiSpam": spam, "@/lib/lead-events": points, "@/lib/api": { CMS_BASE_URL: "https://cms.invalid" },
    "@/lib/firebase": { db: {} }, "firebase/firestore": {
      addDoc: async (_, data) => { if (failDb) throw Error("offline"); db.push(data); return { id: "private" }; },
      collection: () => ({}), serverTimestamp: () => 1,
    },
  }, {
    process: { env: { NEXT_PUBLIC_FIREBASE_PROJECT_ID: "test" } },
    fetch: async (_, init) => { forwarded.push(JSON.parse(init.body)); return Response.json(payload, { status }); },
  });
  const { submitEnquiry } = moduleUnderTest("lib/submit-enquiry", {}, {
    window: b.window, fetch: async (path, init) => {
      init.headers.set("Origin", site);
      const req = new Request(site + path, init);
      const response = await POST(req, { params: Promise.resolve({ type }) });
      const event = ga.siteEvent(req, response);
      if (event) events.push(event);
      return response;
    },
  });
  const body = { name: "Private", email: "private@example.com", ...(floor && { enquiryType: "floorplan_download" }),
    ...(filtered && { _hp_company: "filled" }) };
  const res = await submitEnquiry(type, body, floor);
  assert.deepEqual(forwarded, [body]);
  assert.doesNotMatch(JSON.stringify([writes, events]), /private/i);
  return { res, writes, db, events };
}
test("each saved form triggers one correctly attributed event in each destination", async () => {
  for (const kind of ["general", "project", "floorplan"]) {
    const { res, writes, db, events } = await submit({ type: kind === "general" ? kind : "project", floor: kind === "floorplan" });
    assert.equal(res.status, 201);
    assert.equal(db.length, 0);
    assert.equal(writes.length, 1);
    assert.deepEqual([...writes[0].blobs], [kind, "organic", "google", "/kedar"]);
    assert.deepEqual(events.map(e => [e.name, e.params.form_name]), [["generate_lead", kind]]);
  }
});
test("ignore filtered or unconfirmed successes, rejected requests and failed saves", async () => {
  for (const args of [{ status: 200, payload: { filtered: true } }, { payload: {} },
    { status: 400 }, { status: 503, filtered: true }, { status: 503, failDb: true }]) {
    const { writes, db, events } = await submit(args);
    assert.equal(writes.length + db.length + events.length, 0);
  }
});
test("count a successful fallback once and never retry a lead if analytics fails", async () => {
  const fallback = await submit({ status: 503 });
  assert.equal(fallback.writes.length, 1);
  assert.equal(fallback.db.length, 1);
  assert.equal(fallback.events.length, 1);
  const blocked = await submit({ failAnalytics: true });
  assert.equal(blocked.res.status, 201);
  assert.equal(blocked.db.length, 0);
});

test("report visible pages once across hydration, back/forward cache and Next transitions", () => {
  const b = browser({ hidden: true });
  assert.equal(b.calls.length, 0);
  b.document.hidden = false;
  b.listeners.visibilitychange();
  b.entry();
  b.entry();
  b.location.pathname = "/contact";
  b.entry();
  b.location.search = "?phone=private";
  b.entry();
  b.listeners.pageshow({ persisted: true });
  b.location.pathname = "/unknown-private";
  b.entry();
  assert.deepEqual(b.events().map(e => e.params.page_title), ["/rudraksh", "/contact", "/contact"]);
  b.window["ga-disable-G-3DM88X5L1W"] = true;
  b.location.pathname = "/";
  assert.equal(b.entry(), undefined);
  b.click("tel:123");
  assert.equal(b.calls.length, 3);
});

const interaction = (headers = {}, opts = {}) => new Request(site + "/api/analytics", {
  method: "POST", headers: { Origin: site, "X-Lead-Channel": "direct", "X-Lead-Page": "/contact",
    "X-Site-Event": "page_view", ...headers }, ...opts,
});
test("reject foreign, malformed, opted-out and fake conversion events", () => {
  for (const bad of [{ Origin: "https://example.invalid" }, { Origin: "" }, { "Sec-Fetch-Site": "cross-site" },
    { "X-Lead-Channel": "private" }, { "X-Lead-Page": "/contact?private" }, { DNT: "1" }, { "Sec-GPC": "1" },
    { "X-Site-Event": "generate_lead" }, { "X-Site-Event": "private" }]) {
    assert.equal(ga.siteEvent(interaction(bad)), undefined);
  }
  assert.equal(ga.siteEvent(interaction({}, { body: "private" })), undefined);
  assert.equal(ga.siteEvent(interaction({}, { method: "GET" })), undefined);
  assert.equal(ga.siteEvent(interaction(), new Response(null, { headers: { "X-Lead-Saved": "general" } })), undefined);
});

test("Google gets a fresh event ID, no browser identifiers, and no advertising consent", async () => {
  const outbound = [];
  const { deliver } = moduleUnderTest("lib/ga4", { "./lead-events": points }, {
    fetch: async (url, init) => { outbound.push({ url, ...init }); return new Response(null, { status: 204 }); },
  });
  const event = ga.siteEvent(interaction({
    "X-Lead-Landing": "/private", "X-Lead-Engine": "private", "X-Visible-Ms": "345",
    "X-User-Id": "private", "Cookie": "_ga=private", "CF-Connecting-IP": "192.0.2.1",
    "User-Agent": "private", Referer: site + "/private",
  }));
  await deliver(event, "");
  await deliver(event, "test-only");
  await deliver(event, "test-only");
  assert.equal(outbound.length, 2);
  const [a, b] = outbound.map(r => JSON.parse(r.body));
  assert.notEqual(a.client_id, b.client_id);
  assert.match(a.client_id, /^\d+\.\d+$/);
  assert.deepEqual(a.consent, { ad_user_data: "DENIED", ad_personalization: "DENIED" });
  assert.equal(a.events[0].params.engagement_time_msec, 300);
  assert.ok(a.events[0].params.session_id > 0);
  assert.doesNotMatch(JSON.stringify(outbound), /192\.0\.2\.1|private|_ga=|user_id|ip_override|user_agent/i);
  assert.equal(outbound[0].url.origin, "https://www.google-analytics.com");
  assert.equal(outbound[0].url.searchParams.get("measurement_id"), "G-3DM88X5L1W");
  assert.equal(outbound[0].redirect, "manual");
  assert.doesNotMatch(outbound[0].body, /test-only/);
});

test("the queue carries only sanitized events and delivery failures cannot interrupt a save", async () => {
  const pending = [], messages = [], calls = [], warnings = [];
  const ctx = { waitUntil: task => pending.push(task) };
  const { record, consume } = moduleUnderTest("lib/ga4", { "./lead-events": points }, {
    console: { warn: (...args) => warnings.push(args) },
    fetch: async url => { calls.push(url); throw Error(String(url)); },
  });
  const env = { GA4_EVENTS: { send: async body => { messages.push({ body }); } } };
  const req = interaction({ "User-Agent": "private", "Cookie": "private", "X-Lead-Landing": "/contact" });
  record(req, env, ctx);
  record(interaction({ "X-Site-Event": "generate_lead" }), env, ctx);
  record(req, { GA4_EVENTS: { send: async () => { throw Error("private"); } } }, ctx);
  record(req, {}, ctx);
  await Promise.all(pending);
  assert.equal(messages.length, 1);
  assert.doesNotMatch(JSON.stringify(messages), /private|client_id|session_id/);
  const secret = { GA4_API_SECRET: "test-only" };
  await consume({ queue: "unrelated", messages }, secret);
  assert.equal(calls.length, 0);
  await consume({ queue: "mukund-site-ga4", messages }, secret);
  assert.equal(calls.length, 1);
  assert.equal(warnings.length, 3);
  assert.doesNotMatch(JSON.stringify(warnings), /private|test-only/);
});
