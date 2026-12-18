# Organic enquiry reporting

Start with saved enquiries in Cloudflare, then compare them with Google Search Console clicks for the same dates. Keep the reporting periods and time zones aligned. These are separate aggregate reports. There is no visitor-level join or reliable way to tell which exact query produced a lead.

## Count saved enquiries

Run this read-only query in [Workers Analytics Engine](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) for the website account. The dataset needs a first accepted event before it contains data.

```sql
SELECT blob2 AS channel, blob3 AS engine, blob4 AS landing, blob1 AS form_kind,
       SUM(_sample_interval) AS leads
FROM mukund_leads
WHERE timestamp >= NOW() - INTERVAL '28' DAY
GROUP BY channel, engine, landing, form_kind
ORDER BY leads DESC
FORMAT JSON
```

* Filter to `channel = organic` for search referrals. Use `engine = google` to compare just Google with Search Console. The other values separate paid, campaigns, referrals, direct and unknown traffic. The Cloudflare sum accounts for [sampling](https://developers.cloudflare.com/analytics/analytics-engine/sampling/).
* The three kinds are general contact, project enquiry and floor-plan request. A successful CMS save or its Firestore fallback contributes once per accepted submission. Filtered submissions and failed writes contribute nothing. Repeat submissions can represent the same buyer.
* Organic attribution requires a recognized search host or an explicit organic medium and recognized search source. Known ad identifiers and paid media override search. A missing referrer can undercount organic visits. The same tab retains the landing page through internal navigation for up to 30 minutes between tracked actions. A new campaign replaces the entry. Dynamic pages use their section.
* These are classifications from the browser. They are unsuitable for identity, billing, or access decisions. Do not add email addresses, phone numbers, names, message text, record identifiers or raw URLs to either analytics destination.

## Cross-check Google Analytics

In the [linked GA4 property](https://analytics.google.com/analytics/web/#/a384423825p524511923/realtime/overview), use **Event count** and **Views**. Each eligible visible page navigation reports `page_view`. Dynamic paths use their section name. `phone_click` and `whatsapp_click` measure link clicks only. The site has no separate visit-booking form. Confirm visits with sales.

Only the website Worker reports [`generate_lead`](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead) after a saved enquiry. The event includes `form_name`, `traffic_channel`, `lead_source` and `landing_page`. Use event-scoped custom dimensions to break down these values. Browser settings, network errors, third-party chat frames and delivery failures can limit coverage. Use Analytics Engine as the saved-enquiry cross-check. Never add the two totals.

### Privacy and delivery

* The browser sends allowed categories to the website. The event request omits credentials and referrer. The site does not load a Google Analytics script or create analytics cookies. The existing tab storage retains only attribution categories, a grouped landing page and a timestamp. Previews, Do Not Track, Global Privacy Control and the GA opt-out are skipped.
* The Worker checks the production origin, page, event and attribution against allowlists. Only the sanitized event enters `mukund-site-ga4`. A separate queue consumer sends it to web stream G-3DM88X5L1W via [Measurement Protocol](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference). It has no visitor request or form body. Advertising personalization and user data for ads are denied. Unsent messages expire after five minutes. The consumer does not retry delivery.
* GA4 requires a client ID. A fresh random value is generated at delivery and discarded for each event. Use event totals and the supplied channel labels. User, session, engagement, geographic and built-in acquisition reports cannot reliably represent people or journeys in this implementation. A page title is a sanitized page path. Pre-deployment activity cannot be reconstructed.
* Keep `GA4_API_SECRET` in the website repository's encrypted Actions secrets. The deploy step provisions the Worker secret after the public build. For rotation, create a replacement in the linked web stream, update the Actions secret, deploy and verify Realtime before retiring the old key. Never include it in a public variable, log, or client script.
* For diagnostics, open a public page in Chrome, check the first-party POST to `/api/analytics`, then look for the matching path under Realtime. A 204 alone does not prove GA4 recorded the event. Do not send test enquiries in production.


## Compare search visibility

Use [Search Console](https://search.google.com/search-console) for the verified domain or the www HTTPS property. Check the submitted sitemap, the Page indexing report and URL Inspection for Google-selected canonicals on the home, Rudraksh, Kedar, Projects and Contact pages. A live HTTP check alone cannot confirm indexing.

In Performance, select Web and compare the last 28 complete days with the previous 28. Filter queries using **Doesn't match regex** with `(?i)(mukund|mukundh|mgm|m[ .-]*g[ .-]*m)` to estimate non-brand clicks. This definition excludes company terms and keeps project names. Save the dates, clicks, impressions and top landing pages. Anonymous queries can be absent. Compare against Google organic submissions by landing page from the first full day of tracking. Historical submissions have no new attribution.

Run `node --test tests/*.test.mjs` under Node 24 to check the browser events and save path without writing a lead or calling any external service.
