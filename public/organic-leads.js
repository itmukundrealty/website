// Runs before the delayed mobile React bundles. No form values enter this module.
(() => {
  if (location.origin !== "https://www.mukundmgmrealty.com" ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1" || window.mukundLeads) return;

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

  // Load the isolated Google tag only on an action, never on the initial page load.
  const measurement = "G-3DM88X5L1W";
  let loaded = false;
  function tag() { window.mukundLayer.push(arguments); }
  function event(name, form) {
    const { channel, engine, landing } = touch();
    const context = {
      page_location: location.origin + page(), page_referrer: "", page_title: page(),
      traffic_channel: channel, lead_source: channel === "organic" ? engine : channel,
      landing_page: landing,
      ...(channel === "organic" && { campaign_source: engine, campaign_medium: "organic" }),
    };
    if (!loaded) {
      window.mukundLayer = [];
      tag("consent", "default", {
        analytics_storage: "denied", ad_storage: "denied",
        ad_user_data: "denied", ad_personalization: "denied",
      });
      tag("set", "ads_data_redaction", true);
      tag("js", new Date());
      tag("config", measurement, {
        ...context, send_page_view: false, allow_google_signals: false,
        allow_ad_personalization_signals: false, allow_enhanced_conversions: false,
      });
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurement + "&l=mukundLayer";
      document.head.appendChild(script);
      loaded = true;
    }
    tag("event", name, { ...context, send_to: measurement, ...(form && { form_name: form }) });
  }
  arrive();
  window.mukundLeads = {
    touch,
    saved(kind) {
      if (["general", "project", "floorplan"].includes(kind)) event("generate_lead", kind);
    },
  };
  document.addEventListener("click", e => {
    const link = e.target.closest?.("a[href]");
    if (link?.protocol === "tel:") event("phone_click");
    if (link?.protocol === "https:" &&
        ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(link.hostname)) {
      event("whatsapp_click");
    }
  }, true);
})();
