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
    URL, Request, Headers, Response, ...globals,
  });
  return exports;
}
const paths = moduleUnderTest("lib/site-paths");
const points = moduleUnderTest("lib/lead-events", { "./site-paths": paths });
const spam = moduleUnderTest("utils/antiSpam");

function browser({ url = site + "/rudraksh", referrer = "", navigator = {}, store = new Map() } = {}) {
  const window = {}, scripts = [], listeners = {};
  const location = new URL(url);
  const document = {
    referrer, currentScript: { dataset: { pages: paths.INDEXABLE_PATHS.join(",") } },
    addEventListener(type, fn) { listeners[type] = fn; },
    createElement() { return {}; }, head: { appendChild(s) { scripts.push(s); } },
  };
  const sessionStorage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
  vm.runInNewContext(script, { window, location, URL, URLSearchParams, navigator, document, sessionStorage, performance });
  return { window, scripts, location, store, entry: () => window.mukundLeads?.touch(),
    click: href => listeners.click({ target: { closest: () => new URL(href) } }),
    events: () => Array.from(window.mukundLayer || []).filter(e => e[0] === "event") };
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
  assert.deepEqual(b.events().map(e => e[1]), ["phone_click", "whatsapp_click"]);
  assert.equal(b.scripts.length, 1);
  assert.equal(b.window.mukundLayer[0][2].analytics_storage, "denied");
  assert.equal(b.events()[0][2].landing_page, "/careers");
  assert.doesNotMatch(JSON.stringify([b.window.mukundLayer, [...b.store]]), /private/);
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
  if (failAnalytics) b.window.mukundLeads.saved = () => { throw Error("blocked"); };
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
    window: b.window, fetch: (path, init) => POST(new Request(site + path, init), { params: Promise.resolve({ type }) }),
  });
  const body = { name: "Private", email: "private@example.com", ...(floor && { enquiryType: "floorplan_download" }),
    ...(filtered && { _hp_company: "filled" }) };
  const res = await submitEnquiry(type, body, floor);
  assert.deepEqual(forwarded, [body]);
  assert.doesNotMatch(JSON.stringify([writes, b.events()]), /private/i);
  return { res, writes, db, events: b.events() };
}
test("each saved form triggers one correctly attributed event in each destination", async () => {
  for (const kind of ["general", "project", "floorplan"]) {
    const { res, writes, db, events } = await submit({ type: kind === "general" ? kind : "project", floor: kind === "floorplan" });
    assert.equal(res.status, 201);
    assert.equal(db.length, 0);
    assert.equal(writes.length, 1);
    assert.deepEqual([...writes[0].blobs], [kind, "organic", "google", "/kedar"]);
    assert.deepEqual(events.map(e => [e[1], e[2].form_name]), [["generate_lead", kind]]);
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
