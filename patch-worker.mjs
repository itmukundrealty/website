import fs from "node:fs";
import path from "node:path";

const filesToPatch = [
  path.join(import.meta.dirname, ".open-next/server-functions/default/handler.mjs"),
  path.join(import.meta.dirname, ".open-next/worker.js")
];

for (const filePath of filesToPatch) {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, "utf8");
    let initial = content;

    // Patch 1: Function.apply(null, scopeParams).apply(null, scopeValues)
    content = content.replace(
      /Function\.apply\(null,(\w+)\)\.apply\(null,(\w+)\)/g,
      "(function(){try{return Function.apply(null,$1).apply(null,$2)}catch(e){return function(){}}})()"
    );

    // Patch 2: Function(source)()
    content = content.replace(
      /Function\((\w+)\)\(\)/g,
      "(function(){try{return Function($1)()}catch(e){return function(){}}})()"
    );

    if (content !== initial) {
      fs.writeFileSync(filePath, content, "utf8");
      console.log(`[patch-worker] Successfully patched dynamic Function in: ${path.basename(filePath)}`);
    } else {
      console.log(`[patch-worker] No unhandled dynamic Function found in: ${path.basename(filePath)}`);
    }
  }
}

// Harden Cloudflare /_next/image handling:
// 1. Add Cache-Control for non-immutable remote images (e.g. Firebase Storage)
// 2. Guard env.IMAGES against >19MB inputs or quota errors with raw stream fallback
const imagesJsPath = path.join(import.meta.dirname, ".open-next/cloudflare/images.js");
if (fs.existsSync(imagesJsPath)) {
  let imgContent = fs.readFileSync(imagesJsPath, "utf8");
  let imgModified = false;

  const cacheTarget = `  if (imageResponseFlags.immutable) {
    response.headers.set("Cache-Control", "public, max-age=315360000, immutable");
  }`;
  const cacheReplacement = `  if (imageResponseFlags.immutable) {
    response.headers.set("Cache-Control", "public, max-age=315360000, immutable");
  } else {
    response.headers.set("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000");
  }`;
  if (imgContent.includes(cacheTarget)) {
    imgContent = imgContent.replace(cacheTarget, cacheReplacement);
    imgModified = true;
  }

  const transformTarget = `    const outputFormat = parseResult.format ?? contentType;
    const imageSource = env.IMAGES.input(imageStream);
    const imageTransformationResult = await imageSource.transform({
      width: parseResult.width,
      fit: "scale-down"
    }).output({
      quality: parseResult.quality,
      format: outputFormat
    });
    const outputImageStream = imageTransformationResult.image();
    const response2 = createImageResponse(outputImageStream, imageTransformationResult.contentType(), {
      immutable
    });
    return response2;`;
  const transformReplacement = `    const upstreamSize = Number(imageResponse.headers.get("content-length") || 0);
    if (upstreamSize > 19 * 1024 * 1024) {
      return createImageResponse(imageStream, contentType, { immutable });
    }
    const outputFormat = parseResult.format ?? contentType;
    const [transformStream, fallbackStream] = imageStream.tee();
    try {
      const imageSource = env.IMAGES.input(transformStream);
      const imageTransformationResult = await imageSource.transform({
        width: parseResult.width,
        fit: "scale-down"
      }).output({
        quality: parseResult.quality,
        format: outputFormat
      });
      await fallbackStream.cancel().catch(() => {});
      const outputImageStream = imageTransformationResult.image();
      return createImageResponse(outputImageStream, imageTransformationResult.contentType(), {
        immutable
      });
    } catch (imgErr) {
      warn("IMAGES transform failed, returning original image:", imgErr);
      await transformStream.cancel().catch(() => {});
      return createImageResponse(fallbackStream, contentType, { immutable });
    }`;
  if (imgContent.includes(transformTarget)) {
    imgContent = imgContent.replace(transformTarget, transformReplacement);
    imgModified = true;
  }

  if (imgModified) {
    fs.writeFileSync(imagesJsPath, imgContent, "utf8");
    console.log("[patch-worker] Hardened .open-next/cloudflare/images.js with Cache-Control and safe fallback");
  }
}

// Wrap /_next/image in worker.js with Cloudflare Edge Cache (caches.default)
const workerJsPath = path.join(import.meta.dirname, ".open-next/worker.js");
if (fs.existsSync(workerJsPath)) {
  let workerContent = fs.readFileSync(workerJsPath, "utf8");
  const imgRouteTarget = `return await handleImageRequest(url, request.headers, env);`;
  const imgRouteReplacement = `const cfCache = typeof caches !== "undefined" ? caches.default : null;
                if (cfCache && request.method === "GET") {
                    const accept = request.headers.get("Accept") || "";
                    const fmt = accept.includes("image/avif") ? "avif" : accept.includes("image/webp") ? "webp" : "orig";
                    const cacheUrl = new URL(url.href);
                    cacheUrl.searchParams.set("_fmt", fmt);
                    const cachedImg = await cfCache.match(cacheUrl.toString());
                    if (cachedImg) return cachedImg;
                    const imgRes = await handleImageRequest(url, request.headers, env);
                    if (imgRes.ok) {
                        ctx.waitUntil(cfCache.put(cacheUrl.toString(), imgRes.clone()).catch(() => {}));
                    }
                    return imgRes;
                }
                return await handleImageRequest(url, request.headers, env);`;
  if (workerContent.includes(imgRouteTarget) && !workerContent.includes("cfCache.match(cacheUrl.toString())")) {
    workerContent = workerContent.replace(imgRouteTarget, imgRouteReplacement);
    fs.writeFileSync(workerJsPath, workerContent, "utf8");
    console.log("[patch-worker] Added Cloudflare Edge Cache for /_next/image in worker.js");
  }
}

// Ensure _headers is present in .open-next/assets for Cloudflare static caching
const headersSrc = path.join(import.meta.dirname, "public/_headers");
const headersDest = path.join(import.meta.dirname, ".open-next/assets/_headers");
if (fs.existsSync(headersSrc) && fs.existsSync(path.dirname(headersDest))) {
  fs.copyFileSync(headersSrc, headersDest);
  console.log("[patch-worker] Copied public/_headers to .open-next/assets/_headers");
}

// Serve the generated crawler instructions directly from Workers Static Assets.
// They are constant for each deployment and do not need a Next.js invocation.
fs.copyFileSync(
  path.join(import.meta.dirname, ".next/server/app/robots.txt.body"),
  path.join(import.meta.dirname, ".open-next/assets/robots.txt")
);

// Preserve OpenNext's named exports and route every non-document request unchanged.
const bootstrap = fs.readFileSync(path.join(import.meta.dirname, "mobile-start.js"), "utf8");
const originalWorker = path.join(import.meta.dirname, ".open-next/open-next-worker.js");
const buildId = fs.readFileSync(path.join(import.meta.dirname, ".next/BUILD_ID"), "utf8").trim();
if (!fs.readFileSync(workerJsPath, "utf8").includes("import { projectDocument }")) {
  fs.renameSync(workerJsPath, originalWorker);
  fs.writeFileSync(workerJsPath, `import worker from "./open-next-worker.js";
import { projectDocument } from "../project-cache.mjs";
import { mobileDocument } from "../mobile-document.mjs";
import { record, consume } from "../src/lib/ga4.ts";
export * from "./open-next-worker.js";
export default {
  ...worker,
  queue: consume,
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (path === "/api/analytics") {
      record(request, env, ctx);
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
    const response = await projectDocument(request, ctx, ${JSON.stringify(buildId)},
      () => worker.fetch(request, env, ctx), caches.default);
    if (request.method === "POST" && path.startsWith("/api/enquiries/")) {
      record(request, env, ctx, response);
    }
    return mobileDocument(request, response, ${JSON.stringify(bootstrap)});
  }
};
`);
}
