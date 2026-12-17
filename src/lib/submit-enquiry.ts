declare global {
  interface Window {
    mukundLeads?: {
      touch(): { channel: string; engine: string; landing: string };
      saved(kind: string): void;
    };
  }
}

// Attribution is carried separately from the existing CMS and CRM payloads.
export async function submitEnquiry(type: "general" | "project", data: object, keepalive = false) {
  const headers = new Headers({ "Content-Type": "application/json" });
  try {
    const entry = window.mukundLeads?.touch();
    if (entry) {
      headers.set("X-Lead-Channel", entry.channel);
      headers.set("X-Lead-Engine", entry.engine);
      headers.set("X-Lead-Landing", entry.landing);
    }
  } catch { /* Analytics must never prevent a submission. */ }

  const response = await fetch("/api/enquiries/" + type, {
    method: "POST", headers, body: JSON.stringify(data), keepalive,
  });
  const kind = response.headers.get("X-Lead-Saved");
  if (response.ok && kind) {
    try { window.mukundLeads?.saved(kind); } catch { /* Keep the original form result. */ }
  }
  return response;
}
