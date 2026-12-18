import assert from "node:assert/strict";
import test from "node:test";
import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server.js";
import nextConfig from "../next.config.ts";

const www = "https://www.mukundmgmrealty.com";
const apex = "https://mukundmgmrealty.com";

async function route(url) {
  return unstable_getResponseFromNextConfig({
    url, nextConfig, headers: { host: new URL(url).host },
  });
}

test("legacy paths redirect directly to the preferred HTTPS host and preserve attribution", async () => {
  const paths = [
    ["/index.html", "/"],
    ["/mukund-sadan.html", "/mukund-sadan"],
    ["/favicon.ico", "/icon.png"],
    ["/gokuldham.html", "/gokuldham"],
    ...[1, 2, 3, 4, 5].map(n => ["/sitemap" + n + ".xml", "/sitemap.xml"]),
  ];
  for (const origin of [www, apex]) {
    for (const [from, to] of paths) {
      const query = "?utm_source=google&utm_medium=organic";
      const response = await route(origin + from + query);
      assert.equal(response.status, 308, origin + from);
      assert.equal(response.headers.get("location"), www + to + query);
    }
  }
});

test("canonical paths do not loop and unrelated filenames stay untouched", async () => {
  for (const path of ["/", "/mukund-sadan", "/icon.png", "/gokuldham", "/sitemap.xml", "/sitemap6.xml", "/gokuldhamXhtml", "/sitemap2Xxml", "/other.html"]) {
    const response = await route(www + path);
    assert.equal(response.headers.get("location"), null, path);
  }
  const current = await route(apex + "/sitemap.xml");
  assert.equal(current.status, 308);
  assert.equal(current.headers.get("location"), www + "/sitemap.xml");
});
