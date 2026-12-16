# Direct Meiro SDK event contract (ETS)

Implementation: `src/tracking.js`. The SDK (`https://ets-demo.eu1.pipes.meiro.io/mpt.js`) is loaded only after analytics consent and posts to `https://ets-demo.eu1.pipes.meiro.io/collect/etstur-web` (source **Etstur Web**). Shared attributes use `mpt('set', {demo: true, demo_site: 'ets', brand: 'etstur'})`. The SDK supplies browser/session identifiers.

Every app event (except the strictly validated `page_view` / `form_submit`) also carries `demo: true`, `demo_site: 'ets'`, `brand: 'etstur'`, `page_location` and `page_title`.

| Event | Trigger | Fields |
|---|---|---|
| page_view | Route entry or initial consent | page_title, url, referrer |
| search | Submit hotel search / “Oda Ara” | search_term, destination, item_category: hotel, otel_city, start_date, end_date, adults, children, travel_type, origin (only for Uçak + Otel / Otobüs + Otel) |
| view_search_results | Results page | search_term, destination, item_category: hotel, otel_city, items |
| select_item | Open hotel | item_list_name, item_category: hotel, otel_city, items |
| view_item | Hotel detail | commerce fields¹ |
| add_to_wishlist | Add to Favorilerim | commerce fields¹ |
| add_to_cart | “Oda Seç” | commerce fields¹, room_type, board_type |
| begin_checkout | “Rezervasyona Devam Et” | commerce fields¹, quote_id, booking_session_id, room, board, destination, start_date, end_date, adults, children, travel_type |
| form_start | First booking form focus | form_id |
| form_submit | Valid booking form submission | form_id |
| purchase | Simulated booking submission | commerce fields¹, transaction_id, order_id, booking_type: simulated, quote_id, destination, start_date, end_date, room, board, adults, children, travel_type |
| select_promotion | Homepage story/campaign/theme card | promotion_name |
| filter_results | Sort or filter change | sort or filter |

¹ Commerce fields (read by existing ets-demo instance attributes): `currency: 'TRY'`, `value` (TL total for the stay), `item_category: 'hotel'`, `otel_city` (hotel destination, e.g. “Bodrum”), `brand: 'etstur'`, `items`.

Item fields: item_id, item_name, item_category (hotel), item_category2 (destination), item_brand (etstur), price, quantity. All monetary amounts are TL example values. Order ID (`ETS-DEMO-…`) is generated on form submission; reloading the confirmation does not send another purchase.

The installed SDK strictly validates page_view and form_submit. Their arguments must not include arbitrary fields; shared demo markers belong in `set`. Named custom events accept object payloads. Automatic link tracking and tracking rules are disabled, avoiding duplicate automatic events and form scraping.

Names and email entered into the booking form are never sent or persisted. Do not add them when extending the demo. No payment/ID data is requested. Consent rejection blocks SDK loading; withdrawal blocks new app event calls and updates SDK persistence consent; re-acceptance restores consent. Events before consent are not replayed. No consent-specific event type is sent.

## ETS lifecycle extension

`ets_demo_state` is a synthetic-only snapshot event (same payload as the DERTOUR `dtr_demo_state`) with `demo_site: 'ets'`, `currency: 'TRY'`, a random run ID, revision, producer event time (`updated_at`), lifecycle `action`, `event_id`, experiment arm, persona, stage, destination, separate marketing/media permissions (`email_permission`, `ads_permission`), **`efilli_consent_marketing: 'true' | 'false'`** (mirrors the synthetic marketing-permission checkbox), quote/booking/watch context, owned extras (`transfer_owned`, `ancillary_value` 2.400 TL, `ancillary_margin` 720 TL per transfer), contact-step keys and outcome values (`searched`, `checkout_started`, `confirmed`, `net_booking`, `repeat_booking`, `booked_value`, `net_value`). Meiro derives decisions and eligibility from the inputs; a client-provided decision is not used. Events are ordered by producer time then receipt time to withstand batching.

`ets_touchpoint` records a live web impression/click or eligible email preview with event ID, run ID, decision, channel, action, experiment and destination (`synthetic: true`, `demo_site: 'ets'`). Gallery previews do not count as communication. This is not an email-delivered/open event.

The website polls `https://ets-demo.eu1.pipes.meiro.io/profile-api/ets-demo?identifier_type=user_id&identifier_value=<SDK user_id>` and reads `attributes.ets_decision` (dimensions: run_id, revision, decision, reason, marketing) and `attributes.ets_message_eligibility` (dimensions: revision, eligible, reason) — the same dimensions as the DERTOUR `dtr_decision` / `dtr_message_eligibility`. A decision is rendered only when run_id and revision match the current local state.

See [demo-runbook.md](demo-runbook.md). Meiro object IDs: `meiro/manifest.json`. When the Demo Studio confirms a booking, the Etstur Web source transform adds an `order_submitted` event (user_id, browser, email, crm_customer_id of a synthetic pool customer) — the website itself never sends typed names or emails.

## Bodrum Web Push pilot

`ets_demo_state` includes optional `watch_push_offer`. The website sets it to `bodrum-agaya-2027-06` after the Meiro SDK reports a successful subscription for the specific Agaya Bodrum watch. It clears the field when the visitor turns off browser notifications or ends the watch. The pilot also uses the existing watch threshold, price, expiry, explicit permission, booking stage, and service case fields. Meiro owns the native Web Push subscription, delivery, and click events.

For the abandoned-booking demo, `quote_push_reminder` is true only for the opted-in Bodrum pilot quote. The journey uses the current quote ID, checkout stage, expiry, last action and simulated clock. The notification URL carries only the quote ID. The original browser restores the room, dates, party, board and total from its saved quote.

## Bodrum shortlist and advisor pilot

Submitting the Bodrum results form emits the existing `generate_lead` event on Etstur Web after analytics consent. The payload contains a synthetic `lead_id` and matching `event_id`, `lead_source` (`ets-bodrum-advisor`), `lead_type` (`bodrum_advisor_request`), the selected hotel IDs and labels, the travel priority, and the optional `shortlist_email_requested` flag. The form has no fields for real contact details. Repeating an identical form in the same browser session reopens the existing receipt. `generate_lead` represents a submitted request. Qualification and conversion are separate events.

## Bodrum pre-trip transfer

My Trips uses the confirmed booking destination, package type, upcoming arrival, demo treatment and consent, service-case state, and transfer ownership. Adding a transfer emits the existing `ets_demo_state` action `extra` with the same `booking_id` and `transfer_owned: true`. Transfer ownership includes a transfer already present on the booking. The website preview does not emit native in-app impression or click events.

## Native Web Banner events

`ets_demo_state` includes `feedback_rating`, a numeric score from 1 to 5 when feedback exists for the current booking and `null` otherwise. A replacement booking clears the prior stay's rating. The repeat-booking banner uses a separate inline slot (`#ets-meiro-repeat-booking`) on My Trips. Its Meiro audience requires a completed synthetic Agaya Bodrum booking, a 4 or 5 rating, marketing permission, and no open service case.

The Meiro SDK automatically emits `web_banner_impression`, `web_banner_click` and `web_banner_close` for native banners. Do not also emit these through `track()` or duplicate them as `ets_touchpoint`. Standard payloads include `banner_id`, `banner_name`, `banner_type`, `placement`, `source_slug`, `url`, `path` and `host`; click events also include `action_text` and `href`. The ETS banner IDs are not configured yet (`NATIVE_BANNERS` in `src/demo/NativeBanners.jsx`).
