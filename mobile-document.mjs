// Pages with server-rendered heroes or a preloaded lead project card.
const pages = new Set([
  "/", "/projects", "/rudraksh", "/kedar", "/ashoka-business-center", "/kailash",
  "/ajanta-business-center", "/bhargavi-gloria-residency", "/evanna-homes",
  "/gokuldham", "/kudva-grandeur", "/madhuban-apartments", "/mathura-residency",
  "/mukund-sadan", "/nandagokul-apartments", "/nandadeep-apartments",
]);

export function mobileDocument(request, response, bootstrap) {
  if (request.method !== "GET" || response.status !== 200 ||
      !response.headers.get("content-type")?.startsWith("text/html") ||
      !pages.has(new URL(request.url).pathname) || request.headers.has("rsc")) {
    return response;
  }

  // Vary downstream responses only. The shared edge cache stores the original.
  const result = new Response(response.body, response);
  result.headers.append("Vary", "User-Agent");
  if (!/Mobile|Android|iPhone|iPod/i.test(request.headers.get("user-agent") || "")) {
    return result;
  }
  result.headers.delete("etag");
  return new HTMLRewriter()
    .on("head", {
      element(head) {
        head.prepend("<script>" + bootstrap + "</script>", { html: true });
      },
    })
    .on("script[src][async]", {
      element(script) {
        const src = script.getAttribute("src");
        if (script.hasAttribute("type") || !/^\/_next\/static\/chunks\/[\w.~-]+\.js$/.test(src)) return;
        script.removeAttribute("src");
        script.setAttribute("type", "text/plain");
        script.setAttribute("data-next-chunk", src);
      },
    })
    .transform(result);
}
