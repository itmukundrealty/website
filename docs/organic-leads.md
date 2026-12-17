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

In the [linked GA4 property](https://analytics.google.com/analytics/web/#/p524511923/realtime/overview), look for `generate_lead` with `form_name`, `traffic_channel`, `lead_source` and `landing_page`. The event is sent to stream G-3DM88X5L1W after a save acknowledgement. See [Google's event reference](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead). Custom parameters may require event-scoped custom dimensions to appear in standard reports.

`phone_click` and `whatsapp_click` are link clicks only. The site has no separate visit-booking form. Confirm visits with sales. Third-party chat frames, ad blockers, privacy settings and immediate navigation can limit browser events. Do not add GA4 and Cloudflare counts together.

The Google tag loads only after a tracked action. Google Analytics and advertising storage default to denied, with advertising personalization and Google signals disabled. The tag can send cookieless events. The site's tab storage contains only category values, a grouped landing page and a timestamp. The tracker skips previews, Global Privacy Control and Do Not Track.

## Compare search visibility

Use [Search Console](https://search.google.com/search-console) for the verified domain or the www HTTPS property. Check the submitted sitemap, the Page indexing report and URL Inspection for Google-selected canonicals on the home, Rudraksh, Kedar, Projects and Contact pages. A live HTTP check alone cannot confirm indexing.

In Performance, select Web and compare the last 28 complete days with the previous 28. Filter queries using **Doesn't match regex** with `(?i)(mukund|mukundh|mgm|m[ .-]*g[ .-]*m)` to estimate non-brand clicks. This definition excludes company terms and keeps project names. Save the dates, clicks, impressions and top landing pages. Anonymous queries can be absent. Compare against Google organic submissions by landing page from the first full day of tracking. Historical submissions have no new attribution.

Run `node --test tests/*.test.mjs` under Node 24 to check the browser events and save path without writing a lead or calling any external service.
