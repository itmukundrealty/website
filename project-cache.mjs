// Only the public, build-time Rudraksh document is independent of CMS data.
// Use a per-build key so the HTML can never outlive the chunks it references.
export async function projectDocument(request, ctx, buildId, render, cache) {
  const { pathname, search, origin } = new URL(request.url);
  const { headers } = request;
  if (
    !cache || request.method !== "GET" || pathname !== "/rudraksh" || search ||
    !headers.get("accept")?.includes("text/html") ||
    ["authorization", "cookie", "range", "rsc", "next-router-prefetch", "next-router-state-tree"]
      .some((name) => headers.has(name)) ||
    /no-cache|no-store/i.test(headers.get("cache-control") || "")
  ) return render();

  const key = new Request(origin + "/rudraksh?__build=" + buildId);
  const hit = await cache.match(key).catch(() => undefined);
  if (hit) {
    // Cloudflare may rewrite max-age on cache entries. Always revalidate the
    // browser copy so returning visitors get the current deployment.
    const document = new Response(hit.body, hit);
    document.headers.set("Cache-Control", "no-cache, must-revalidate");
    return document;
  }

  const response = await render();
  const policy = response.headers.get("cache-control") || "";
  if (
    response.status === 200 && response.headers.get("content-type")?.startsWith("text/html") &&
    !response.headers.has("set-cookie") && !/private|no-store|no-cache/i.test(policy) &&
    /s-maxage=[1-9]/i.test(policy)
  ) {
    const copy = new Response(response.clone().body, response);
    copy.headers.set("Cache-Control", "public, max-age=0, s-maxage=300");
    ctx.waitUntil(cache.put(key, copy).catch(() => {}));
  }
  return response;
}
