import { test, expect } from "@playwright/test";
import {
  bodrumPushOffer,
  bodrumPushURL,
  bodrumQuotePath,
} from "../../src/demo/bodrumPushOffer.js";

test.beforeEach(async ({ context }) => {
  await context.route("https://ets-demo.eu1.pipes.meiro.io/**", (route) => {
    if (new URL(route.request().url()).pathname === "/mpt.js") {
      return route.fulfill({
        contentType: "text/javascript",
        body: `
        window.demoPushCalls = [];
        window.mpt = function (command, key, callback) {
          if (command === 'get') callback('test-browser');
          if (command === 'webPush') {
            window.demoPushCalls.push(key);
            return Promise.resolve(key === 'subscribe' ? 'subscribed' : 'unsubscribed');
          }
        };
      `,
      });
    }
    return route.fulfill({ contentType: "application/json", body: "{}" });
  });
});

test("an opted-in Bodrum push opens the exact priced offer in a new tab", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Tümünü Kabul Et", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Meiro · Demo Studio", exact: true })
    .click();
  await page.getByRole("button", { name: "Seed explicit price watch" }).click();
  await page.getByRole("link", { name: "Open exact Bodrum offer" }).click();
  await expect(page.locator(".booking-summary")).toContainText("120.000 TL");
  const subscribe = page.getByRole("button", {
    name: "Fiyat düşünce tarayıcımda bildir",
  });
  await expect(subscribe).toBeEnabled();
  expect(await page.evaluate(() => window.demoPushCalls)).toEqual([]);
  await subscribe.click();
  await expect(
    page.getByRole("status").filter({ hasText: "tarayıcı bildirimleri etkin" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Meiro · Demo Studio", exact: true })
    .click();
  const drop = page.getByRole("button", {
    name: "Simulate price drop to 95.000 TL",
  });
  await drop.click();
  await expect(drop).toBeDisabled();
  const snapshots = await page.evaluate(() =>
    window.__etsEvents.filter((item) => item.name === "ets_demo_state"),
  );
  expect(snapshots.at(-1).payload).toMatchObject({
    action: "price_changed",
    watch_hotel_id: bodrumPushOffer.hotel_id,
    watch_push_offer: bodrumPushOffer.id,
    watch_price: bodrumPushOffer.alertPrice,
  });

  const landing = await context.newPage();
  await landing.goto(new URL(bodrumPushURL, baseURL).href);
  await expect(
    landing.getByRole("heading", { name: /Agaya Bodrum/, level: 1 }),
  ).toBeVisible();
  await expect(landing.locator(".booking-summary")).toContainText("95.000 TL");
  await expect(
    landing.getByRole("button", { name: /Rezervasyona Devam Et/ }),
  ).toBeVisible();
  expect(new URL(landing.url()).searchParams.get("start")).toBe(
    bodrumPushOffer.trip.start,
  );
  expect(new URL(landing.url()).searchParams.get("end")).toBe(
    bodrumPushOffer.trip.end,
  );

  await landing
    .getByRole("button", { name: "Tarayıcı bildirimlerini kapat" })
    .click();
  await expect(
    landing.getByText("Tarayıcı bildirimleri kapatıldı."),
  ).toBeVisible();
  expect(await landing.evaluate(() => window.demoPushCalls)).toEqual([
    "unsubscribe",
  ]);
  const anotherStay = new URL(landing.url());
  anotherStay.searchParams.set("departure", "Ankara");
  await landing.goto(anotherStay.href);
  await expect(landing.locator(".booking-summary")).not.toContainText(
    "95.000 TL",
  );
});

test("the booking reminder restores only the same unexpired saved Bodrum quote", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Tümünü Kabul Et", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Meiro · Demo Studio", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save the Agaya Bodrum quote" })
    .click();
  const savedLink = page.getByRole("link", {
    name: "Open saved Bodrum checkout",
  });
  const pathname = await savedLink.getAttribute("href");
  const clickURL = new URL(pathname, baseURL);
  expect(clickURL.pathname).toBe(bodrumQuotePath);
  expect([...clickURL.searchParams.keys()]).toEqual(["savedQuote"]);
  const quoteId = clickURL.searchParams.get("savedQuote");
  expect(quoteId).toMatch(/^[a-f0-9-]{36}$/);
  await savedLink.click();
  const guestForm = page.getByRole("heading", { name: "Misafir bilgileri" });
  await expect(guestForm).toBeVisible();
  await expect(page.locator(".booking-summary")).toContainText("196.000 TL");
  await page
    .getByRole("button", { name: "Rezervasyonumu tarayıcıda hatırlat" })
    .click();
  await expect(
    page.getByText("Bu teklif için tarayıcı hatırlatması etkin."),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Meiro · Demo Studio", exact: true })
    .click();
  await page.getByRole("button", { name: /Leave for 30 minutes/ }).click();
  const lastSnapshot = await page.evaluate(
    () =>
      window.__etsEvents.filter((item) => item.name === "ets_demo_state").at(-1)
        .payload,
  );
  expect(lastSnapshot).toMatchObject({
    action: "advance",
    stage: "checkout",
    quote_id: quoteId,
    quote_push_reminder: true,
  });
  expect(
    Date.parse(lastSnapshot.demo_clock) -
      Date.parse(lastSnapshot.last_action_at),
  ).toBe(30 * 60 * 1000);

  const landing = await context.newPage();
  await landing.goto(clickURL.href);
  const summary = landing.locator(".booking-summary");
  await expect(summary).toContainText("Agaya Bodrum");
  await expect(summary).toContainText("Standart Oda");
  await expect(summary).toContainText("Ultra Her Şey Dahil");
  await expect(summary).toContainText("196.000 TL");
  await expect(landing.locator(".checkout-form")).toContainText(
    /14\.06\.2027.*21\.06\.2027.*2 Yetişkin/,
  );

  const wrongQuote = new URL(clickURL);
  wrongQuote.searchParams.set(
    "savedQuote",
    "00000000-0000-0000-0000-000000000000",
  );
  await landing.goto(wrongQuote.href);
  await expect(
    landing.getByRole("heading", {
      name: "Kaydedilen teklif artık kullanılamıyor",
    }),
  ).toBeVisible();
  await expect(landing.locator(".checkout-form")).toHaveCount(0);

  await page.getByRole("button", { name: "+48 hours" }).click();
  await landing.goto(clickURL.href);
  await expect(
    landing.getByRole("heading", {
      name: "Kaydedilen teklif artık kullanılamıyor",
    }),
  ).toBeVisible();
  await expect(landing.locator(".checkout-form")).toHaveCount(0);
});
