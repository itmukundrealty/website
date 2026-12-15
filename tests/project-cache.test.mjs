import { test } from "node:test";
import assert from "node:assert/strict";
import { projectDocument } from "../project-cache.mjs";

function fixture() {
  const entries = new Map();
  const cache = {
    async match(key) { return entries.get(key.url)?.clone(); },
    async put(key, value) { entries.set(key.url, value); },
  };
  let count = 0;
  return async ({ path = "/rudraksh", build = "a", method = "GET", headers = {}, status = 200, extra = {} } = {}) => {
    const req = new Request("https://www.mukundmgmrealty.com" + path, {
      method, headers: { Accept: "text/html", ...headers },
    });
    const render = async () => new Response(String(++count), {
      status, headers: { "Content-Type": "text/html", "Cache-Control": "s-maxage=3600", ...extra },
    });
    return (await projectDocument(req, { waitUntil() {} }, build, render, cache)).text();
  };
}

test("uses a fresh document on each release", async () => {
  const fetchPage = fixture();
  assert.equal(await fetchPage(), "1");
  assert.equal(await fetchPage(), "1");
  assert.equal(await fetchPage({ build: "b" }), "2");
});

test("never serves cached HTML to navigation, forms, other paths or personalized requests", async () => {
  const fetchPage = fixture();
  await fetchPage();
  for (const request of [
    { path: "/rudraksh?_rsc=1" }, { path: "/contact" }, { method: "POST" },
    { headers: { RSC: "1" } }, { headers: { Cookie: "preview=yes" } },
    { headers: { Authorization: "test" } }, { headers: { Accept: "text/x-component" } },
  ]) assert.notEqual(await fetchPage(request), "1");
});

test("never stores errors, private content, cookies or React streams", async () => {
  for (const options of [
    { status: 503 }, { extra: { "Set-Cookie": "a=b" } },
    { extra: { "Cache-Control": "private" } }, { extra: { "Content-Type": "text/x-component" } },
  ]) {
    const fetchPage = fixture();
    await fetchPage(options);
    assert.equal(await fetchPage(), "2");
  }
});
