// Runs before the delayed mobile React bundles. No form values enter this module.
(() => {
  const blocked = () => navigator.globalPrivacyControl || navigator.doNotTrack === "1" ||
    window.doNotTrack === "1" || window["ga-disable-G-3DM88X5L1W"] === true;
  if (location.origin !== "https://www.mukundmgmrealty.com" ||
      blocked() || window.mukundLeads) return;

  const pages = new Set(document.currentScript.dataset.pages.split(","));
  const page = () => {
    const path = location.pathname.replace(/\/$/, "") || "/";
    if (pages.has(path)) return path;
    return path.match(/^\/(insights|company-announcements|careers)\//)?.[0].slice(0, -1) || "/other";
  };
  const engines = {
    google: /^(?:www\.)?google\.(?:com|co\.in|in|co\.uk|com\.au|ae|com\.sa|ca|de|fr|com\.sg|com\.qa|com\.bh|com\.kw|co\.nz)$/,
    bing: /^(?:www\.)?bing\.com$/,
    yahoo: /^(?:[a-z]{2}\.)?search\.yahoo\.com$/,
    duckduckgo: /^(?:www\.)?duckduckgo\.com$/,
    ecosia: /^(?:www\.)?ecosia\.org$/,
    brave: /^search\.brave\.com$/,
    baidu: /^(?:www\.)?baidu\.com$/,
    yandex: /^(?:www\.)?yandex\.(?:ru|com)$/,
  };
  const channels = ["direct", "organic", "referral", "paid", "campaign"];
  const key = "mukund.entry.v1";
  const lifetime = 30 * 60 * 1000;
  let entry;
  function remember(channel, engine = "other", landing = page()) {
    entry = { channel, engine, landing, time: Date.now() };
    try { sessionStorage.setItem(key, JSON.stringify(entry)); } catch { /* Memory only. */ }
  }
  function fresh(value) {
    return value && channels.includes(value.channel) &&
      (value.engine === "other" || Object.hasOwn(engines, value.engine)) &&
      (pages.has(value.landing) || value.landing === "/other") &&
      value.time <= Date.now() && Date.now() - value.time < lifetime;
  }
  function touch() {
    if (fresh(entry)) remember(entry.channel, entry.engine, entry.landing);
    else remember("direct");
    return entry;
  }
  function arrive() {
    const q = new URLSearchParams(location.search);
    const medium = q.get("utm_medium")?.trim().toLowerCase();
    const source = q.get("utm_source")?.trim().toLowerCase();
    let host = "";
    try { host = new URL(document.referrer).hostname; } catch { /* No referrer. */ }
    const engine = Object.keys(engines).find(name => engines[name].test(host));
    if (["gclid", "dclid", "gbraid", "wbraid", "msclkid", "gad_source", "gad_campaignid", "ttclid"]
          .some(id => q.has(id)) || /^(?:cpc|ppc|cpm|cpv|display|paid.*|retargeting)$/.test(medium)) {
      return remember("paid");
    }
    if (medium || source || q.has("utm_campaign")) {
      if (medium === "organic" && Object.hasOwn(engines, source || engine)) {
        return remember("organic", source || engine);
      }
      return remember("campaign");
    }
    if (engine) return remember("organic", engine);
    if (host && host !== location.hostname && host !== "mukundmgmrealty.com") return remember("referral");
    if (host || performance.getEntriesByType("navigation")[0]?.type === "reload") {
      try { entry = JSON.parse(sessionStorage.getItem(key)); } catch { /* Storage disabled. */ }
    }
    touch();
  }

  // Only same-origin enum headers. No Google tag, ID, URL, referrer, or contact data.
  let viewed;
  let visibleSince = document.hidden ? performance.now() : 0;
  function elapsed() {
    const now = performance.now();
    const ms = Math.min(1800000, Math.floor((now - visibleSince) / 100) * 100);
    visibleSince = now;
    return ms;
  }
  function report(name, current) {
    if (blocked() || current === "/other" || document.hidden) return;
    const { channel, engine, landing } = touch();
    void fetch("/api/analytics", {
      method: "POST", mode: "same-origin", credentials: "omit",
      referrerPolicy: "no-referrer", redirect: "error", keepalive: true,
      headers: {
        "X-Site-Event": name, "X-Lead-Channel": channel, "X-Lead-Engine": engine,
        "X-Lead-Landing": landing, "X-Lead-Page": current,
        "X-Visible-Ms": String(elapsed()),
      },
    }).catch(() => {});
  }
  function visit() {
    if (blocked()) return;
    const current = page();
    // React also calls touch after hydration and on each Next.js transition.
    if (!document.hidden && viewed !== location.pathname) {
      viewed = location.pathname;
      report("page_view", current);
    }
    return { ...touch(), current };
  }
  arrive();
  window.mukundLeads = { touch: visit };
  document.addEventListener("visibilitychange", () => {
    visibleSince = performance.now();
    if (!document.hidden) visit();
  });
  window.addEventListener("pageshow", e => {
    if (e.persisted) { viewed = undefined; visit(); }
  });
  document.addEventListener("click", e => {
    const link = e.target.closest?.("a[href]");
    if (link?.protocol === "tel:") report("phone_click", page());
    if (link?.protocol === "https:" &&
        ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(link.hostname)) {
      report("whatsapp_click", page());
    }
  }, true);
  visit();
})();
