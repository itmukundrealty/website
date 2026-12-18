import { attributionFor, publicPage } from "./lead-events";

const site = "https://www.mukundmgmrealty.com";
const interactions = new Set(["page_view", "phone_click", "whatsapp_click"]);
const forms = new Set(["general", "project", "floorplan"]);

// The browser may report intent. Only an accepted enquiry response can supply a form.
export function siteEvent(request: Request, response?: Response) {
  const { headers } = request;
  const url = new URL(request.url);
  if (request.method !== "POST" || headers.get("Origin") !== site ||
      (headers.has("Sec-Fetch-Site") && headers.get("Sec-Fetch-Site") !== "same-origin")) return;
  const attribution = attributionFor(request);
  if (!attribution || attribution.channel === "unknown") return;
  const page = publicPage(headers.get("X-Lead-Page") || "");
  if (page === "/other") return;
  const form = response?.headers.get("X-Lead-Saved") || "";
  const name = response ? "generate_lead" : headers.get("X-Site-Event") || "";
  if (response) {
    if (!response.ok || !forms.has(form) ||
        !/^\/api\/enquiries\/(general|generalEnquiries|project|projectEnquiries)$/.test(url.pathname)) return;
  } else if (!interactions.has(name) || url.pathname !== "/api/analytics" ||
             url.search || (request.body !== null && headers.get("Content-Length") !== "0")) return;

  const { channel, source, landing } = attribution;
  const elapsed = Number(headers.get("X-Visible-Ms"));
  const duration = Number.isInteger(elapsed) && elapsed > 0 && elapsed <= 1800000
    ? Math.floor(elapsed / 100) * 100 : 0;
  return {
    name,
    params: {
      page_location: site + page, page_title: page, traffic_channel: channel,
      lead_source: channel === "organic" ? source : channel, landing_page: landing,
      ...(channel === "organic" && { source, medium: "organic" }),
      ...(form && { form_name: form }),
      ...(duration && { engagement_time_msec: duration }),
    },
  };
}

type SiteEvent = NonNullable<ReturnType<typeof siteEvent>>;

// GA requires a client ID. Generate it here for one event only. No person or
// device identifier is accepted, persisted, or reused across events.
export function measurement(event: SiteEvent) {
  const seconds = Math.floor(Date.now() / 1000);
  const random = crypto.getRandomValues(new Uint32Array(1))[0] + 1;
  return {
    client_id: String(random) + "." + seconds,
    consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
    events: [{ name: event.name, params: { ...event.params, session_id: seconds } }],
  };
}

export async function deliver(event: SiteEvent, secret: string) {
  if (!secret) return;
  try {
    const endpoint = new URL("https://www.google-analytics.com/mp/collect");
    endpoint.searchParams.set("measurement_id", "G-3DM88X5L1W");
    endpoint.searchParams.set("api_secret", secret);
    const result = await fetch(endpoint, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(4000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(measurement(event)),
    });
    if (!result.ok) console.warn("Analytics response", result.status);
  } catch {
    // Exceptions can include the secret-bearing endpoint. Do not log or retry.
    console.warn("Analytics delivery unavailable");
  }
}

type Producer = { GA4_EVENTS: { send(event: SiteEvent): Promise<void> } };
type Background = { waitUntil(task: Promise<void>): void };
type Events = { queue: string; messages: readonly { body: SiteEvent }[] };

export function record(request: Request, env: Producer, ctx: Background, response?: Response) {
  try {
    const event = siteEvent(request, response);
    if (!event) return;
    ctx.waitUntil(env.GA4_EVENTS.send(event).catch(() => {
      console.warn("Analytics queue unavailable");
    }));
  } catch {
    // Measurement must never change a successful form response or trigger another save.
    console.warn("Analytics unavailable");
  }
}

// No visitor request context, cookies or IP headers in this Worker invocation.
export async function consume(batch: Events, env: { GA4_API_SECRET: string }) {
  if (batch.queue !== "mukund-site-ga4") return;
  await Promise.all(batch.messages.map(message => deliver(message.body, env.GA4_API_SECRET)));
}
