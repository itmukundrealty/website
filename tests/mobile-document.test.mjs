import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { mobileDocument } from "../mobile-document.mjs";

test("desktop HTML, RSC data, forms and API responses keep their original body", async () => {
  for (const [path, method, ua, mime] of [
    ["/", "GET", "Desktop", "text/html"],
    ["/contact", "GET", "Android Mobile", "text/html"],
    ["/rudraksh", "GET", "iPhone", "text/x-component"],
    ["/rudraksh", "POST", "Android", "text/html"],
    ["/api/revalidate", "GET", "Mobile", "application/json"],
  ]) {
    const request = new Request("https://example.com" + path, { method, headers: { "User-Agent": ua } });
    const response = new Response("original", { headers: { "Content-Type": mime } });
    const result = mobileDocument(request, response, "");
    assert.equal(await result.text(), "original");
  }
});

for (const pathname of ["/", "/projects"]) {
  test("first tap loads local chunks and waits for the relevant controls on " + pathname, () => {
    const source = readFileSync(new URL("../mobile-start.js", import.meta.url), "utf8");
    const loaded = [];
    const slots = ["/_next/static/chunks/main.js", "https://example.com/foreign.js"].map(nextChunk => ({
      dataset: { nextChunk },
      replaceWith: script => loaded.push(script.src),
    }));
    const window = new EventTarget();
    const document = {
      readyState: "interactive",
      querySelectorAll: () => slots,
      createElement: () => ({}),
    };
    runInNewContext(source, { document, window, location: { pathname }, AbortController, setTimeout, clearTimeout });
    let clicks = 0;
    const button = { isConnected: true, closest: () => null, click: () => clicks++ };
    window.closest = () => button;
    window.dispatchEvent(new Event("pointerdown"));
    window.dispatchEvent(new Event("click"));
    assert.equal(clicks, 0);
    window.dispatchEvent(new Event("site-interactive"));
    if (pathname === "/projects") {
      assert.equal(clicks, 0);
      window.dispatchEvent(new Event("projects-interactive"));
    }
    window.dispatchEvent(new Event("site-interactive"));
    assert.equal(clicks, 1);
    assert.deepEqual(loaded, ["/_next/static/chunks/main.js"]);
  });
}
