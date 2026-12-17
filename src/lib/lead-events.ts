import { INDEXABLE_PATHS } from "./site-paths";

const engines = new Set(["google", "bing", "yahoo", "duckduckgo", "ecosia", "brave", "baidu", "yandex"]);
const channels = new Set(["direct", "organic", "referral", "paid", "campaign"]);
const paths = new Set<string>([...INDEXABLE_PATHS, "/project-enquire"]);

// Treat all attribution headers as untrusted. No IDs, form fields or raw URLs.
export function leadPoint(request: Request, kind: "general" | "project" | "floorplan") {
  const { headers } = request;
  if (new URL(request.url).origin !== "https://www.mukundmgmrealty.com" ||
      headers.get("Sec-GPC") === "1" || headers.get("DNT") === "1") return;

  const channel = headers.get("X-Lead-Channel") || "";
  // A blocked or opted-out browser sends no attribution.
  if (!channel) return;
  const source = headers.get("X-Lead-Engine") || "";
  const path = headers.get("X-Lead-Landing") || "";
  const organic = channel === "organic" && engines.has(source);
  const valid = channels.has(channel) && (channel !== "organic" || organic);
  const attribution = valid ? channel : "unknown";
  return {
    indexes: [attribution],
    blobs: [kind, attribution, organic ? source : "other", paths.has(path) ? path : "/other"],
    doubles: [1],
  };
}
