# ETS × Meiro demo

## What is live

The website sends events directly through Meiro's Web SDK to the **Etstur Web** source on https://ets-demo.eu1.pipes.meiro.io. Meiro computes destination/lifecycle decisions and preview eligibility; the website polls the narrow `ets-demo` Profile API (`ets_decision`, `ets_message_eligibility`) and renders only a matching run and revision. A stale/missing response keeps the public personalization slot empty. The presenter can still inspect an explicitly labelled local rule preview.

Open `/demo` or click **Meiro · Demo Studio**. Accept analytics cookies (**Tümünü Kabul Et**) to demonstrate live Meiro. No API token belongs in the website or Netlify environment. The Profile API is intentionally public and must return only ETS synthetic decision/eligibility fields, not contact information.

Prerequisite (to verify on the instance before presenting): the `ets_demo_state` / `ets_touchpoint` event types, the `ets_decision` / `ets_message_eligibility` attributes and the `ets-demo` Profile API endpoint exist on ets-demo. This repository does not create or call them; until they respond, the Studio shows “Local rule preview · not live Meiro”.

## Twelve-minute presentation

1. Reset a Researcher scenario. Select Treatment and keep the explicitly synthetic marketing permission enabled (sent as `efilli_consent_marketing: 'true'`). Reset keeps the experiment arm; the arm can be manually overridden for presentation only.
2. Research a destination (default Bodrum) and advance two demo hours. Wait for **Live Meiro decision**. Close the panel; the personalized card (“Bodrum tatilin seni bekliyor”) appears below the campaign bubbles.
3. Start a saved quote and advance 30 minutes. Open Email previews and preview the eligible recovery email (“Tatiline sadece bir adım kaldı”). The CTA opens the exact stored stay in a new tab (`/rezervasyon/:hotel?…`). The quote expires after 48 demo hours; changed/expired offers are blocked and require a new selection.
4. Confirm a demo booking. Recovery disappears; the pre-trip decision offers an unowned airport transfer. **Rezervasyonlarım** shows dates, party, room, board and the checklist.
5. Add the synthetic 2.400 TL transfer (assumed 720 TL contribution). The upsell stops. Essential service content remains.
6. Complete the trip, submit feedback, and inspect rebooking. Open a service case to demonstrate marketing suppression. Cancellation also stops recovery and pre-trip offers and zeroes net stay/ancillary value.
7. Reset to Frequent traveler (`vip`) or Lapsed traveler (`lapsed`) to show distinct recognition and win-back decisions. Switch to Control or withdraw marketing permission to see neutral content.
8. For the Web Push pilot, use the Agaya Bodrum price-watch scene below. Watch expiry, cancellation and purchase suppress alerts. Changed selections use the normal reference price.
9. Open Value & reporting, then Meiro Reporting. Explain observed synthetic activity separately from the editable hypothetical ROI example (defaults: 85.000 TL net booking value, 12% margin, 170.000 TL intervention cost → 140% illustrative ROI).

Time advances only for this synthetic scenario. It never changes instance time or other journeys. Marketing previews have a 24-demo-hour cap and a per-step/per-trip deduplication key, mirrored locally (and expected to be enforced in Meiro). The template gallery is explicitly a design preview and does not count as an eligible communication.

## Meiro navigation

All objects below are on ets-demo with plain names; IDs are in [`meiro/manifest.json`](../meiro/manifest.json).

**Reporting** (Engage → Reporting):

- **Web Analytics** — GA-style: sessions, users, page views, engagement/bounce, engagement time, conversion rate, revenue, sessions per day, default channel group (from UTM + referrer), device (viewport), new vs returning, sources, campaigns, landing pages, session funnel (search → hotel view → cart → checkout → booking) and destinations. Built on the row-per-session attributes **Web sessions** and **Web funnel**. Includes historical sessions already on the instance (no device info: shown as *Bilinmiyor*, excluded from the device chart).
- **Business KPIs** — net booking revenue (TL), bookings, average booking value, cancellation rate, weekly trend, revenue by sales channel (Online / Acente / Çağrı merkezi), destination, top hotels, board and party mix, known customers, repeat customers, online-research-then-agency customers, average CLV, loyalty mix, known vs anonymous profiles and suppression counts. Built on **Booking ledger**, **Booking summary**, **Identity map** and related attributes.
- **Booking funnel (demo runs)**, **Lifecycle & suppression (demo runs)**, **Commercial value (illustrative)**, **Web Banners (demo interactions)** — the DERTOUR lifecycle dashboards ported to ETS attributes.

**Identity** — sources *CRM*, *Rezervasyon Sistemi*, *ETS Üyelik (CIAM)*, *Müşteri Hizmetleri* hold 300 fictional customers (`ETS-C-100001…`, `@example.com`, IYS/Efilli consent fields). When the Demo Studio confirms a booking, the Etstur Web transform adds an `order_submitted` event with the email + CRM number of a pool customer for the persona (researcher → agency-only customer, vip → Gold/Platinum, lapsed → lapsed), so the anonymous browser is stitched to the CRM/booking/CIAM profile; a Pipe (*Web siparişi → Rezervasyon Sistemi*) then writes the simulated booking confirmation into *Rezervasyon Sistemi*. Use a fresh private window per persona run. Profile attributes to show: *Identity map*, *Booking summary*, *Bookings*, *Online research before offline booking*, *Travel intent*, *Suppression status*.

**Audiences** — `Lifecycle · …` (13 live decisions), *Identified at web order*, *Online research → offline booking*, *Cross-device customers (web + app)*, *Known only from the travel agency*, *Suppress · CRM campaigns / paid media / acquisition*, *Package retargeting · eligible*, *Agency customers researching online*.

**Journeys & campaigns** (drafts, never launched): *Package retargeting · abandoned trip (cross-channel)*, *Price watch alert*, *Online research → travel agency follow-up*, with seven Turkish email/SMS drafts (*Retargeting 1–3*, *Fiyat alarmı*, *Acente danışmanlığı*). The separate Bodrum Web Push draft uses the registered demo website. Email and SMS remain preview channels for this demo.

The website catalogue contains seven Bodrum reference hotels and five synthetic “(Demo)” hotels sharing website IDs (`agaya-bodrum`, `sarpedor-boutique-hotel`, …). Prices are TL reference totals; room, board, party, nights, travel type and explicit simulated price changes determine the current quote total. It is not a live inventory or price feed.

## Measurement boundaries

- Everything in these dashboards is synthetic demo data, including QA runs.
- The 12% booking contribution assumption and 720 TL transfer margin are illustrative, not ETS economics.
- The ROI calculator is a what-if model. It does not claim measured incremental lift or significance.
- No paid-media spend feed or ad-platform export is connected. The demo shows audience eligibility/suppression, not actual spend savings or verified ROAS.
- Manually changing experiment arms is useful for presentation but invalidates causal interpretation. A real pilot needs persistent person-level randomization and an agreed observation window.
- Dynamic packaging and predictive next-trip timing remain roadmap items; no predictive model is claimed.

## Configuration and recovery

`meiro/manifest.json` records the ets-demo object IDs (generated 2026-10-02). To roll back website changes, revert the implementation commit. No deployment was run from this workspace.

Local preview: `npm run dev -- --host 127.0.0.1 --port 5173`.
Build: `npm run build`.
Rule tests: `node --test tests/lifecycle.test.mjs`.
Browser tests: `npm test` (set `PLAYWRIGHT_EXECUTABLE_PATH` if using an existing local Chrome/Chromium).

## Bodrum Web Push pilot

Use the deployed demo origin in a supported desktop browser. Accept analytics cookies, open **Demo Studio**, select **Seed explicit price watch**, and open **Open exact Bodrum offer**. On the hotel page choose **Fiyat düşünce tarayıcımda bildir** and allow notifications. The seeded Agaya Bodrum stay is 14–21 June 2027, two adults, standard room, ultra all-inclusive, hotel only. The threshold is 100.000 TL.

Reopen Demo Studio and select **Simulate price drop to 95.000 TL**. In the [draft Web Push campaign](https://ets-demo.eu1.pipes.meiro.io/channels/web-push/67438fb1-17b8-4b28-8814-7de635079e04), use **Review → Send test** and look up the profile by the browser ID shown in Demo Studio. Click the notification and check the same dates, room and board, and 95.000 TL in the booking summary. The link opens the exact itinerary in any browser. The simulated price uses the matching watch saved in the browser that subscribed. Keep the [journey](https://ets-demo.eu1.pipes.meiro.io/journeys/734e01d8-99de-4408-96a7-7210e73a4563) in draft.

## Bodrum abandoned-booking Web Push pilot

In **Demo Studio**, start a fresh Researcher run and select **Save the Agaya Bodrum quote**. Open **Open saved Bodrum checkout** and select **Rezervasyonumu tarayıcıda hatırlat**. Reopen Demo Studio and select **3 · Leave for 30 minutes**. The saved checkout is 14–21 June 2027, two adults, standard room, ultra all-inclusive, hotel only, at 196.000 TL.

The [draft booking reminder campaign](https://ets-demo.eu1.pipes.meiro.io/channels/web-push/e0fd5413-6373-486d-93df-51417e694b1f) uses the eligible profile’s quote ID in the checkout link. The [journey](https://ets-demo.eu1.pipes.meiro.io/journeys/1c79b363-8ac1-4689-ab5d-fdeff2a6265b) rechecks opt-in, expiry, booking and service-case status before the campaign step. Keep it in draft. A test notification should be tested in the same browser that saved the quote. Other browsers and completed, replaced or expired quotes receive an unavailable-offer message.

## Bodrum shortlist and advisor handoff

Open Bodrum search results and choose **Bodrum listemi oluştur**. Select up to three hotels, choose a priority, and optionally request the demo email preview. Enable analytics to submit the synthetic request. The receipt shows a lead ID and the selected hotels. The optional **Bodrum listesi e-postasını önizle** button opens the designed email without sending it. Its link restores the selected hotels on the results page.

In Meiro, find the request through the [Bodrum advisor review queue](https://ets-demo.eu1.pipes.meiro.io/audiences/5e5311ed-878e-4c3b-a520-0489a0982759) and the [submission Goal](https://ets-demo.eu1.pipes.meiro.io/goals/ecfaaf87-4a84-4323-848c-79b0d7681e99). The queue is a demo handoff view for manual review. The [journey](https://ets-demo.eu1.pipes.meiro.io/journeys/8ca2fe05-d196-451a-8437-e98735510fbd) and [email](https://ets-demo.eu1.pipes.meiro.io/channels/email/2a43bfc9-1495-463a-81b2-b98887d55929) are drafts. No external advisor assignment or email delivery occurs in the demo.

## Bodrum pre-trip transfer

In **Demo Studio**, reset to Researcher, select Bodrum and Treatment, and confirm the demo booking. Open **Rezervasyonlarım**. The transfer card shows the booked hotel and arrival date when the stay starts within 14 days, the trip is hotel-only or flight-plus-hotel, demo marketing permission is granted, and the booking has no transfer or open case. Adding the synthetic 2.400 TL transfer replaces the card with a confirmation on the trip checklist. An open case keeps the checklist and hides the offer.

The [native inline transfer draft](https://ets-demo.eu1.pipes.meiro.io/channels/in-app-messaging/82076c50-a652-46ab-abc4-01c7c0c976d7) targets the [eligible Bodrum transfers audience](https://ets-demo.eu1.pipes.meiro.io/audiences/e11899cc-c12e-43db-96f7-630b5a2c8fee) once per session on `my_trips`. Delivery stays disabled. `my_trips_transfer` is the proposed named placement. The native app team needs to wire the placement and verify the app link on iOS and Android. The draft uses an HTTPS link to the demo transfer section.

The eligibility attribute calculates `hotel_name` and `arrival` only for eligible synthetic profiles. Before using those fields in native creative, review and add the attribute to the managed mobile Profile API and declare it required on the message. The disabled draft uses audience targeting with Bodrum-specific copy. The website preview already renders the hotel and arrival date from the saved booking.

## Native Meiro Web Banners

Two examples are **authored and delivered by Meiro**, alongside the website-rendered lifecycle cards: [In-page · Bodrum sezon sonu](https://ets-demo.eu1.pipes.meiro.io/channels/web-banners/9b0cbda4-385f-4020-80b1-33986a5b6765) (homepage, 5 impressions per session) and [Popup · Fiyat alarmı rehberi](https://ets-demo.eu1.pipes.meiro.io/channels/web-banners/6540341a-5b29-4356-b9f2-c91474ad1ecb) (hotel page, click on “Fiyat alarmı nasıl çalışır?”, 1 per session). They are enabled only on the Etstur Web SDK source and on the hosts `etsdemo.netlify.app`, `127.0.0.1` and `localhost`. Customer content, layout, page/host conditions, trigger and frequency cap live in Engage → Channels → Web Banners; IDs are in `NATIVE_BANNERS` (`src/demo/NativeBanners.jsx`).

| Example | Where / trigger | Planned frequency |
| --- | --- | --- |
| In-page inspiration (compact, image-free strip) | Homepage, empty `#ets-meiro-inpage` slot below the campaign/lifecycle content | 5 impressions per SDK session |
| Price-watch guide (popup) | Hotel detail → **Fiyat alarmı nasıl çalışır?** (`#ets-price-help`, visible with analytics consent) | 1 impression per SDK session |

1. Open a fresh private browser session on https://etsdemo.netlify.app and accept analytics cookies. The SDK and both banners are consent-gated.
2. On the homepage, show the in-page strip and open its editor in Meiro. Change copy, save, and reload the site: creative updates require no website deployment.
3. Open a hotel (e.g. Agaya Bodrum) and click **Fiyat alarmı nasıl çalışır?** near the price-watch control. The native popup opens; its CTA should open the existing price-watch form (`[data-ets-watch-open]`). Close or press Escape to dismiss it.
4. Refresh the hotel page and try again: the session cap prevents another popup impression. Resetting the lifecycle scenario does not reset native SDK caps.
5. Banner metrics are SDK interaction counts (`web_banner_impression` / `click` / `close`), not unique visitors or causal uplift.

Implementation: React provides a stable empty anchor and a hotel-page trigger. The SDK creates an iframe inside the anchor or a popup at document level. On SPA navigation and consent changes, the SDK banner module is reinitialized to re-evaluate page conditions and clean up old content. There is no local creative fallback. Banner CTA links should stay on the current demo host. Rollback: disable the banners in Meiro, or set `web_banners.enabled` to false in code.
