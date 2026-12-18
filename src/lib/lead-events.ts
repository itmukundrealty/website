import { INDEXABLE_PATHS } from "./site-paths";

const engines = new Set(["google", "bing", "yahoo", "duckduckgo", "ecosia", "brave", "baidu", "yandex"]);
const channels = new Set(["direct", "organic", "referral", "paid", "campaign"]);
const paths = new Set<string>([...INDEXABLE_PATHS, "/project-enquire"]);

export const publicPage = (value: string) => paths.has(value) ? value : "/other";

// Treat all attribution headers as untrusted. No IDs, form fields or raw URLs.
export function attributionFor(request: Request) {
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
  return {
    channel: valid ? channel : "unknown",
    source: organic ? source : "other",
    landing: publicPage(path),
  };
}

export function leadPoint(request: Request, kind: "general" | "project" | "floorplan") {
  const attribution = attributionFor(request);
  if (!attribution) return;
  const { channel, source, landing } = attribution;
  return {
    indexes: [channel],
    blobs: [kind, channel, source, landing],
    doubles: [1],
  };
}
